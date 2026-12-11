import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGIN_RE = /^(https:\/\/gabri3lazevedo\.github\.io|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)$/i;

function getCorsHeaders(req?: Request): Record<string, string> {
  const reqOrigin = req?.headers.get("origin") || "";
  const allowOrigin = ALLOWED_ORIGIN_RE.test(reqOrigin)
    ? reqOrigin
    : "https://gabri3lazevedo.github.io";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function jsonResponse(body: unknown, status = 200, corsHeaders: Record<string, string> = getCorsHeaders()): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function makeSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "simulador";
}

async function ghFetch(
  path: string,
  pat: string,
  init: RequestInit = {},
): Promise<{ status: number; data: any }> {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${pat}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "ltdia-hub-edge",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

async function createBlob(owner: string, repo: string, pat: string, contentUtf8: string): Promise<string> {
  const { status, data } = await ghFetch(`/repos/${owner}/${repo}/git/blobs`, pat, {
    method: "POST",
    body: JSON.stringify({
      content: utf8ToBase64(contentUtf8),
      encoding: "base64",
    }),
  });
  if (status === 401) {
    throw new Error("Token GH_PAT inválido ou expirado no Supabase (GitHub 401). Gera um novo Fine-Grained PAT para 'ltdia-hub' e corre: supabase secrets set GH_PAT=\"...\"");
  }
  if (status >= 300 || !data?.sha) {
    throw new Error(`Falha ao criar blob no GitHub (${status}): ${data?.message || "erro"}`);
  }
  return data.sha;
}

async function getBranchHeadSha(owner: string, repo: string, branch: string, pat: string): Promise<string> {
  const refRes = await ghFetch(`/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(branch)}`, pat);
  if (refRes.status === 401) {
    throw new Error("Token GH_PAT inválido ou expirado no Supabase (GitHub 401). Gera um novo Fine-Grained PAT para 'ltdia-hub' e corre: supabase secrets set GH_PAT=\"...\"");
  }
  if (refRes.status >= 300 || !refRes.data?.object?.sha) {
    throw new Error(`Falha ao ler branch ${branch} (${refRes.status}): ${refRes.data?.message || "erro"}`);
  }
  return refRes.data.object.sha;
}

async function readRepoJson(owner: string, repo: string, ref: string, pat: string, filePath: string): Promise<any[] | null> {
  const { status, data } = await ghFetch(
    `/repos/${owner}/${repo}/contents/${encodeURI(filePath)}?ref=${encodeURIComponent(ref)}`,
    pat,
  );
  if (status === 404) return null;
  if (status === 401) {
    throw new Error("Token GH_PAT inválido ou expirado no Supabase (GitHub 401). Gera um novo Fine-Grained PAT para 'ltdia-hub' e corre: supabase secrets set GH_PAT=\"...\"");
  }
  if (status >= 300 || !data?.content) {
    throw new Error(`Falha ao ler ${filePath} no GitHub (${status}): ${data?.message || "erro"}`);
  }
  return JSON.parse(base64ToUtf8(data.content));
}

async function fileExistsInRepo(owner: string, repo: string, ref: string, pat: string, filePath: string): Promise<boolean> {
  const { status } = await ghFetch(
    `/repos/${owner}/${repo}/contents/${encodeURI(filePath)}?ref=${encodeURIComponent(ref)}`,
    pat,
  );
  return status === 200;
}

async function commitTreeChanges(
  owner: string,
  repo: string,
  branch: string,
  pat: string,
  message: string,
  treeItems: Array<{ path: string; mode: string; type: string; sha: string | null }>,
  expectedHeadSha?: string,
): Promise<{ commitSha: string; commitUrl: string }> {
  const headSha = expectedHeadSha || await getBranchHeadSha(owner, repo, branch, pat);

  const commitRes = await ghFetch(`/repos/${owner}/${repo}/git/commits/${headSha}`, pat);
  if (commitRes.status >= 300 || !commitRes.data?.tree?.sha) {
    throw new Error(`Falha ao ler commit base (${commitRes.status}).`);
  }
  const baseTreeSha = commitRes.data.tree.sha;

  const newTreeRes = await ghFetch(`/repos/${owner}/${repo}/git/trees`, pat, {
    method: "POST",
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeItems,
    }),
  });
  if (newTreeRes.status >= 300 || !newTreeRes.data?.sha) {
    throw new Error(`Falha ao criar tree no GitHub (${newTreeRes.status}): ${newTreeRes.data?.message || "erro"}`);
  }

  const newCommitRes = await ghFetch(`/repos/${owner}/${repo}/git/commits`, pat, {
    method: "POST",
    body: JSON.stringify({
      message,
      tree: newTreeRes.data.sha,
      parents: [headSha],
    }),
  });
  if (newCommitRes.status >= 300 || !newCommitRes.data?.sha) {
    throw new Error(`Falha ao criar commit no GitHub (${newCommitRes.status}): ${newCommitRes.data?.message || "erro"}`);
  }

  const patchRef = await ghFetch(`/repos/${owner}/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, pat, {
    method: "PATCH",
    body: JSON.stringify({ sha: newCommitRes.data.sha }),
  });
  if (patchRef.status === 422) {
    const err = new Error("Conflito simultâneo no GitHub (outro colega acabou de publicar). Tenta novamente dentro de 2 segundos.");
    (err as any).httpStatus = 409;
    throw err;
  }
  if (patchRef.status >= 300) {
    throw new Error(`Falha ao atualizar branch ${branch} (${patchRef.status}): ${patchRef.data?.message || "erro"}`);
  }

  return {
    commitSha: newCommitRes.data.sha,
    commitUrl: `https://github.com/${owner}/${repo}/commit/${newCommitRes.data.sha}`,
  };
}

const ALLOWED_COURSE_ICONS = new Set(["code", "chart", "sigma", "org", "stage", "tree", "integral", "bellcurve", "neural", "gantt"]);

function validateCourseFields(body: any, requireId = true) {
  const id = String(body?.id || "").trim().toLowerCase();
  const sigla = String(body?.sigla || "").trim();
  const nome = String(body?.nome || "").trim();
  const semestre = String(body?.semestre || "1.º Semestre").trim();
  const cor = String(body?.cor || "#2563eb").trim();
  const hasCorClaro = body && Object.prototype.hasOwnProperty.call(body, "corClaro");
  const rawCorClaro = String(body?.corClaro || "").trim();
  const hasIcone = body && Object.prototype.hasOwnProperty.call(body, "icone");
  const rawIcone = String(body?.icone || "").trim().toLowerCase();

  if (requireId && !/^[a-z0-9-]{2,20}$/.test(id)) {
    return { error: "ID da disciplina inválido (usa 2–20 letras minúsculas, números ou hífen)." };
  }
  if (sigla.length < 1 || sigla.length > 16) {
    return { error: "A sigla deve ter entre 1 e 16 caracteres." };
  }
  if (nome.length < 2 || nome.length > 100) {
    return { error: "O nome da disciplina deve ter entre 2 e 100 caracteres." };
  }
  if (semestre.length < 1 || semestre.length > 30) {
    return { error: "O semestre deve ter entre 1 e 30 caracteres." };
  }
  if (!/^#[0-9a-f]{6}$/i.test(cor)) {
    return { error: "Cor inválida (usa formato hexadecimal, ex.: #2563eb)." };
  }
  if (rawCorClaro && !/^#[0-9a-f]{6}$/i.test(rawCorClaro)) {
    return { error: "Cor do modo claro inválida (usa formato hexadecimal, ex.: #334155)." };
  }
  if (rawIcone && !ALLOWED_COURSE_ICONS.has(rawIcone)) {
    return { error: "Ícone de cadeira inválido." };
  }
  return {
    id,
    sigla,
    nome,
    semestre,
    cor,
    hasCorClaro,
    corClaro: rawCorClaro || null,
    hasIcone,
    icone: rawIcone || null,
  };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  const reply = (body: unknown, status = 200) => jsonResponse(body, status, corsHeaders);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return reply({ error: "Método não permitido." }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const ghPat = (Deno.env.get("GH_PAT") || "").trim().replace(/^["']|["']$/g, "");
    const ghOwner = Deno.env.get("GH_OWNER") || "Gabri3lAzevedo";
    const ghRepo = Deno.env.get("GH_REPO") || "ltdia-hub";
    const ghBranch = Deno.env.get("GH_BRANCH") || "main";

    if (!supabaseUrl || !serviceRoleKey) {
      return reply({ error: "Configuração Supabase incompleta no servidor." }, 500);
    }

    const authHeader = req.headers.get("Authorization") || "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!jwt) {
      return reply({ error: "Token de autenticação em falta." }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: userData, error: userErr } = await adminClient.auth.getUser(jwt);
    if (userErr || !userData?.user) {
      return reply({ error: "Sessão inválida ou expirada." }, 401);
    }

    const userId = userData.user.id;
    const { data: profile, error: profErr } = await adminClient
      .from("profiles")
      .select("id, role, display_name")
      .eq("id", userId)
      .single();

    if (profErr || !profile) {
      return reply({ error: "Perfil de utilizador não encontrado." }, 403);
    }

    const isAdmin = profile.role === "admin";
    let body: any = null;
    try {
      body = await req.json();
    } catch {
      return reply({ error: "Corpo JSON inválido ou malformado." }, 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reply({ error: "O corpo do pedido deve ser um objeto JSON." }, 400);
    }
    const action = body?.action || "publish";

    // ==================== ACTION: DELETE_PROFILE ====================
    if (action === "delete_profile") {
      const targetId = String(body?.targetUserId || userId).trim();
      const isSelf = targetId === userId;

      if (!targetId) {
        return reply({ error: "Identificador de perfil inválido." }, 400);
      }
      if (!isSelf && !isAdmin) {
        return reply({ error: "Apenas o moderador pode eliminar perfis de outros utilizadores." }, 403);
      }

      const { data: targetProfile, error: targetErr } = await adminClient
        .from("profiles")
        .select("id, username, display_name, role")
        .eq("id", targetId)
        .single();

      if (targetErr || !targetProfile) {
        return reply({ error: "Perfil não encontrado." }, 404);
      }

      if (targetProfile.role === "admin") {
        if (!isSelf) {
          return reply({ error: "Não é possível eliminar outro perfil de moderador." }, 403);
        }
        const { count: adminCount } = await adminClient
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin");
        if ((adminCount ?? 0) <= 1) {
          return reply(
            { error: "Não podes eliminar o único perfil de moderador ativo do LTDIA Hub." },
            403,
          );
        }
      }

      const { error: delAuthErr } = await adminClient.auth.admin.deleteUser(targetId);
      if (delAuthErr) {
        return reply(
          { error: `Erro ao eliminar conta: ${delAuthErr.message}` },
          500,
        );
      }

      return reply({
        ok: true,
        deletedUserId: targetId,
        deletedUsername: targetProfile.username,
      });
    }

    // ==================== ACTION: RESET_PASSWORD (MOD) ====================
    if (action === "reset_password") {
      if (!isAdmin) {
        return reply({ error: "Apenas o moderador pode redefinir palavras-passe." }, 403);
      }
      const targetId = String(body?.targetUserId || "").trim();
      const newPassword = String(body?.newPassword || "");
      if (!targetId) {
        return reply({ error: "Identificador de perfil inválido." }, 400);
      }
      if (newPassword.length < 6 || newPassword.length > 72) {
        return reply({ error: "A nova palavra-passe deve ter entre 6 e 72 carateres." }, 400);
      }

      const { data: targetProfile, error: targetErr } = await adminClient
        .from("profiles")
        .select("id, username, display_name, role")
        .eq("id", targetId)
        .single();

      if (targetErr || !targetProfile) {
        return reply({ error: "Perfil não encontrado." }, 404);
      }
      if (targetProfile.role === "admin" && targetId !== userId) {
        return reply({ error: "Não é possível redefinir a palavra-passe de outro moderador." }, 403);
      }

      const { error: updErr } = await adminClient.auth.admin.updateUserById(targetId, {
        password: newPassword,
      });
      if (updErr) {
        return reply({ error: `Erro ao redefinir palavra-passe: ${updErr.message}` }, 500);
      }

      return reply({
        ok: true,
        targetUserId: targetId,
        targetUsername: targetProfile.username,
      });
    }

    // ==================== ACTION: DELETE_MATERIAL (OWNER OU MOD) ====================
    if (action === "delete_material") {
      const materialId = String(body?.materialId || "").trim();
      if (!materialId) {
        return reply({ error: "Identificador do material em falta." }, 400);
      }
      const { data: matRow, error: matErr } = await adminClient
        .from("materials")
        .select("id, uploaded_by, storage_path")
        .eq("id", materialId)
        .single();

      if (matErr || !matRow) {
        return reply({ error: "Material não encontrado." }, 404);
      }

      const isOwner = Boolean(matRow.uploaded_by && matRow.uploaded_by === userId);
      if (!isAdmin && !isOwner) {
        return reply({ error: "Apenas o autor ou o moderador podem apagar este material." }, 403);
      }

      const { error: delDbErr } = await adminClient
        .from("materials")
        .delete()
        .eq("id", materialId);
      if (delDbErr) {
        return reply({ error: `Erro ao remover registo do material: ${delDbErr.message}` }, 500);
      }

      let storageWarning: string | null = null;
      if (matRow.storage_path && !String(matRow.storage_path).startsWith("link/")) {
        let canRemoveStorage = isAdmin;
        if (!canRemoveStorage) {
          const ownRes = await adminClient.rpc("storage_object_owned_by", {
            p_bucket: "materials",
            p_path: matRow.storage_path,
            p_user_id: userId,
          });
          if (!ownRes.error) {
            canRemoveStorage = Boolean(ownRes.data);
          } else if (/storage_object_owned_by|does not exist|schema cache|404/i.test(ownRes.error.message || "")) {
            canRemoveStorage = true;
          }
        }
        if (canRemoveStorage) {
          const { error: stErr } = await adminClient.storage
            .from("materials")
            .remove([matRow.storage_path]);
          if (stErr && !/not found|no such/i.test(stErr.message || "")) {
            storageWarning = stErr.message;
          }
        } else {
          storageWarning = "Objeto de Storage pertence a outro utilizador e não foi removido.";
        }
      }

      return reply({
        ok: true,
        deletedMaterialId: materialId,
        storageWarning,
      });
    }

    // A partir daqui todas as ações comunicam com o GitHub
    if (!ghPat) {
      return reply({ error: "Segredo GH_PAT não configurado no Supabase." }, 500);
    }

    // ==================== ACTION: CREATE_COURSE (MOD) ====================
    if (action === "create_course") {
      if (!isAdmin) {
        return reply({ error: "Apenas o moderador pode criar disciplinas." }, 403);
      }
      const parsed = validateCourseFields(body, true);
      if ("error" in parsed) {
        return reply({ error: parsed.error }, 400);
      }

      const coursesJsonPath = "data/courses.json";
      const ucJsonPath = `data/${parsed.id}.json`;
      const baseHeadSha = await getBranchHeadSha(ghOwner, ghRepo, ghBranch, ghPat);
      const existingCourses = (await readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, coursesJsonPath)) || [];

      if (existingCourses.some((c: any) => c?.id === parsed.id)) {
        return reply({ error: `Já existe uma disciplina com o ID "${parsed.id}".` }, 409);
      }

      const newCourse: Record<string, unknown> = {
        id: parsed.id,
        sigla: parsed.sigla,
        nome: parsed.nome,
        semestre: parsed.semestre,
        cor: parsed.cor,
      };
      if (parsed.corClaro) newCourse.corClaro = parsed.corClaro;
      if (parsed.icone) newCourse.icone = parsed.icone;
      newCourse.ficheiro = ucJsonPath;
      const updatedCourses = [...existingCourses, newCourse];

      const ucJsonExists = await fileExistsInRepo(ghOwner, ghRepo, baseHeadSha, ghPat, ucJsonPath);
      const [coursesBlobSha, ucBlobSha] = await Promise.all([
        createBlob(ghOwner, ghRepo, ghPat, JSON.stringify(updatedCourses, null, 2) + "\n"),
        ucJsonExists ? Promise.resolve(null) : createBlob(ghOwner, ghRepo, ghPat, "[]\n"),
      ]);

      const treeItems: Array<{ path: string; mode: string; type: string; sha: string | null }> = [
        { path: coursesJsonPath, mode: "100644", type: "blob", sha: coursesBlobSha },
      ];
      if (ucBlobSha) {
        treeItems.push({ path: ucJsonPath, mode: "100644", type: "blob", sha: ucBlobSha });
      }

      const commit = await commitTreeChanges(
        ghOwner,
        ghRepo,
        ghBranch,
        ghPat,
        `feat(mod): adicionar disciplina ${newCourse.sigla} (${newCourse.nome})`,
        treeItems,
        baseHeadSha,
      );

      return reply({ ok: true, course: newCourse, courses: updatedCourses, ...commit });
    }

    // ==================== ACTION: UPDATE_COURSE (MOD) ====================
    if (action === "update_course") {
      if (!isAdmin) {
        return reply({ error: "Apenas o moderador pode editar disciplinas." }, 403);
      }
      const parsed = validateCourseFields(body, true);
      if ("error" in parsed) {
        return reply({ error: parsed.error }, 400);
      }

      const coursesJsonPath = "data/courses.json";
      const baseHeadSha = await getBranchHeadSha(ghOwner, ghRepo, ghBranch, ghPat);
      const existingCourses = (await readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, coursesJsonPath)) || [];
      const current = existingCourses.find((c: any) => c?.id === parsed.id);
      if (!current) {
        return reply({ error: `Disciplina "${parsed.id}" não encontrada.` }, 404);
      }

      const updatedCourse: Record<string, unknown> = {
        ...current,
        sigla: parsed.sigla,
        nome: parsed.nome,
        semestre: parsed.semestre,
        cor: parsed.cor,
      };
      if (parsed.hasCorClaro) {
        if (parsed.corClaro) updatedCourse.corClaro = parsed.corClaro;
        else delete updatedCourse.corClaro;
      } else if (String(current.cor || "").toLowerCase() !== parsed.cor.toLowerCase()) {
        delete updatedCourse.corClaro;
      }
      if (parsed.hasIcone) {
        if (parsed.icone) updatedCourse.icone = parsed.icone;
        else delete updatedCourse.icone;
      }
      const updatedCourses = existingCourses.map((c: any) => (c?.id === parsed.id ? updatedCourse : c));
      const coursesBlobSha = await createBlob(ghOwner, ghRepo, ghPat, JSON.stringify(updatedCourses, null, 2) + "\n");

      const commit = await commitTreeChanges(
        ghOwner,
        ghRepo,
        ghBranch,
        ghPat,
        `chore(mod): atualizar disciplina ${updatedCourse.sigla} (${updatedCourse.nome})`,
        [{ path: coursesJsonPath, mode: "100644", type: "blob", sha: coursesBlobSha }],
        baseHeadSha,
      );

      return reply({ ok: true, course: updatedCourse, courses: updatedCourses, ...commit });
    }

    // ==================== ACTION: DELETE_COURSE (MOD) ====================
    if (action === "delete_course") {
      if (!isAdmin) {
        return reply({ error: "Apenas o moderador pode apagar disciplinas." }, 403);
      }
      const id = String(body?.courseId || body?.id || "").trim().toLowerCase();
      const force = Boolean(body?.force);
      if (!/^[a-z0-9-]{2,20}$/.test(id)) {
        return reply({ error: "Identificador da disciplina inválido." }, 400);
      }

      const coursesJsonPath = "data/courses.json";
      const baseHeadSha = await getBranchHeadSha(ghOwner, ghRepo, ghBranch, ghPat);
      const existingCourses = (await readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, coursesJsonPath)) || [];
      const target = existingCourses.find((c: any) => c?.id === id);
      if (!target) {
        return reply({ error: `Disciplina "${id}" não encontrada.` }, 404);
      }

      const rawUcPath = String(target.ficheiro || `data/${id}.json`).trim();
      const ucJsonPath = /^data\/[a-z0-9-]{2,20}\.json$/i.test(rawUcPath) ? rawUcPath : `data/${id}.json`;
      const [ucListRaw, matsRes] = await Promise.all([
        readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, ucJsonPath),
        adminClient.from("materials").select("id, storage_path").eq("course_id", id),
      ]);

      const ucList = Array.isArray(ucListRaw) ? ucListRaw : [];
      const matRows = !matsRes.error && Array.isArray(matsRes.data) ? matsRes.data : [];

      if ((ucList.length > 0 || matRows.length > 0) && !force) {
        return reply(
          {
            error: `A disciplina "${target.sigla}" tem ${ucList.length} simulador(es) e ${matRows.length} material(ais). Confirma a eliminação forçada para remover tudo.`,
          },
          409,
        );
      }

      const updatedCourses = existingCourses.filter((c: any) => c?.id !== id);
      const coursesBlobSha = await createBlob(ghOwner, ghRepo, ghPat, JSON.stringify(updatedCourses, null, 2) + "\n");

      const treeItems: Array<{ path: string; mode: string; type: string; sha: string | null }> = [
        { path: coursesJsonPath, mode: "100644", type: "blob", sha: coursesBlobSha },
      ];

      const safeSimPaths = ucList
        .map((sim: any) => String(sim?.caminho || "").trim())
        .filter((p: string) => p.startsWith("simuladores/") && !p.includes(".."));
      const uniquePathsToCheck = Array.from(new Set([ucJsonPath, ...safeSimPaths]));
      const existenceFlags = await Promise.all(
        uniquePathsToCheck.map((p) => fileExistsInRepo(ghOwner, ghRepo, baseHeadSha, ghPat, p).catch(() => false)),
      );
      for (let i = 0; i < uniquePathsToCheck.length; i++) {
        if (existenceFlags[i]) {
          treeItems.push({ path: uniquePathsToCheck[i], mode: "100644", type: "blob", sha: null });
        }
      }

      // Primeiro concluir o commit no GitHub; só depois limpar BD/Storage no Supabase (evita perda irreversível se o GitHub falhar)
      const commit = await commitTreeChanges(
        ghOwner,
        ghRepo,
        ghBranch,
        ghPat,
        `chore(mod): remover disciplina ${target.sigla} (${target.nome})`,
        treeItems,
        baseHeadSha,
      );

      if (matRows.length > 0) {
        await adminClient.from("materials").delete().eq("course_id", id);
        const storagePaths = matRows.map((m: any) => m.storage_path).filter((p: any) => typeof p === "string" && p && !p.startsWith("link/"));
        for (let i = 0; i < storagePaths.length; i += 100) {
          const chunk = storagePaths.slice(i, i + 100);
          await adminClient.storage.from("materials").remove(chunk).catch(() => {});
        }
      }
      await Promise.allSettled([
        adminClient.from("course_notices").delete().eq("course_id", id),
        adminClient.from("activity_feed").delete().eq("course_id", id),
      ]);

      return reply({
        ok: true,
        deletedCourseId: id,
        removedSimulators: ucList.length,
        removedMaterials: matRows.length,
        courses: updatedCourses,
        ...commit,
      });
    }

    // ==================== ACTION: UPDATE SIMULATOR ====================
    if (action === "update_simulator") {
      const uc = String(body?.courseId || "").trim().toLowerCase();
      const simId = String(body?.simulatorId || "").trim();
      const meta = body?.meta || {};

      if (!/^[a-z0-9-]{2,20}$/.test(uc) || !simId) {
        return reply({ error: "Parâmetros de edição inválidos." }, 400);
      }

      const ucJsonPath = `data/${uc}.json`;
      const baseHeadSha = await getBranchHeadSha(ghOwner, ghRepo, ghBranch, ghPat);
      const existingList = (await readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, ucJsonPath)) || [];
      const target = existingList.find((item: any) => item?.id === simId);
      if (!target) {
        return reply({ error: "Simulador não encontrado no catálogo do GitHub." }, 404);
      }

      const isOwner = Boolean(target.authorId && target.authorId === userId);
      if (!isAdmin && !isOwner) {
        return reply(
          { error: "Apenas o autor original ou o moderador podem editar este simulador." },
          403,
        );
      }

      const nextTitulo = String(meta.titulo ?? target.titulo ?? "").trim();
      const nextTeste = String(meta.teste ?? target.teste ?? "Geral").trim() || "Geral";
      const nextUnidades = String(meta.unidades ?? target.unidades ?? "").trim();
      const allowedTipos = new Set(["Banco Oficial", "Treino", "Prática", "Exame"]);
      const rawTipo = String(meta.tipo ?? target.tipo ?? "Treino").trim();
      const nextTipo = allowedTipos.has(rawTipo) ? rawTipo : (target.tipo || "Treino");
      const nextNumPerg = Number.isFinite(Number(meta.numPerguntas))
        ? Math.max(0, Math.round(Number(meta.numPerguntas)))
        : (Number(target.numPerguntas) || 0);

      if (nextTitulo.length < 2 || nextTitulo.length > 180) {
        return reply({ error: "O título deve ter entre 2 e 180 caracteres." }, 400);
      }

      let nextAutor = target.autor || profile.display_name || "Estudante";
      let nextAuthorId = target.authorId;

      if (isAdmin && typeof meta.authorId === "string" && meta.authorId.trim() && meta.authorId !== "__unlinked__") {
        const wantedId = meta.authorId.trim();
        const { data: matchedById } = await adminClient
          .from("profiles")
          .select("id, display_name")
          .eq("id", wantedId)
          .maybeSingle();
        if (matchedById) {
          nextAutor = matchedById.display_name || nextAutor;
          nextAuthorId = matchedById.id;
        }
      } else if (isAdmin && typeof meta.autor === "string" && meta.autor.trim()) {
        const cleanAuthor = meta.autor.trim();
        const authorChanged = cleanAuthor.toLowerCase() !== String(target.autor || "").trim().toLowerCase();
        nextAutor = cleanAuthor;

        if (authorChanged || !nextAuthorId) {
          const { data: allProfiles } = await adminClient
            .from("profiles")
            .select("id, username, display_name");
          if (Array.isArray(allProfiles)) {
            const norm = (s: string) =>
              s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
            const wanted = norm(cleanAuthor);
            const matched = allProfiles.find(
              (p: any) => norm(String(p.display_name || "")) === wanted || norm(String(p.username || "")) === wanted,
            );
            if (matched) {
              nextAutor = matched.display_name || cleanAuthor;
              nextAuthorId = matched.id;
            } else if (authorChanged) {
              nextAuthorId = undefined;
            }
          }
        }
      }

      const updatedEntry: Record<string, unknown> = {
        ...target,
        titulo: nextTitulo,
        teste: nextTeste,
        unidades: nextUnidades,
        tipo: nextTipo,
        autor: nextAutor,
        numPerguntas: nextNumPerg,
      };
      if (nextAuthorId) updatedEntry.authorId = nextAuthorId;
      else delete updatedEntry.authorId;

      const updatedList = existingList.map((item: any) => (item?.id === simId ? updatedEntry : item));
      const jsonBlobSha = await createBlob(ghOwner, ghRepo, ghPat, JSON.stringify(updatedList, null, 2) + "\n");

      const scope = isAdmin ? "mod" : "turma";
      const commit = await commitTreeChanges(
        ghOwner,
        ghRepo,
        ghBranch,
        ghPat,
        `chore(${scope}): editar simulador ${nextTitulo} (autor: ${nextAutor})`,
        [{ path: ucJsonPath, mode: "100644", type: "blob", sha: jsonBlobSha }],
        baseHeadSha,
      );

      return reply({
        ok: true,
        simulator: updatedEntry,
        ...commit,
      });
    }

    // ==================== ACTION: DELETE SIMULATOR ====================
    if (action === "delete") {
      const uc = String(body?.courseId || "").trim().toLowerCase();
      const simId = String(body?.simulatorId || "").trim();
      if (!/^[a-z0-9-]{2,20}$/.test(uc) || !simId) {
        return reply({ error: "Parâmetros de eliminação inválidos." }, 400);
      }

      const ucJsonPath = `data/${uc}.json`;
      const baseHeadSha = await getBranchHeadSha(ghOwner, ghRepo, ghBranch, ghPat);
      const existingList = (await readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, ucJsonPath)) || [];
      const target = existingList.find((item: any) => item?.id === simId);
      if (!target || !target.caminho) {
        return reply({ error: "Simulador não encontrado no catálogo do GitHub." }, 404);
      }

      const isOwner = Boolean(target.authorId && target.authorId === userId);
      if (!isAdmin && !isOwner) {
        return reply(
          { error: "Apenas o autor original ou o moderador podem apagar este simulador." },
          403,
        );
      }

      const updatedList = existingList.filter((item: any) => item?.id !== simId);
      const jsonBlobSha = await createBlob(ghOwner, ghRepo, ghPat, JSON.stringify(updatedList, null, 2) + "\n");

      const treeItems: Array<{ path: string; mode: string; type: string; sha: string | null }> = [
        { path: ucJsonPath, mode: "100644", type: "blob", sha: jsonBlobSha },
      ];

      const safeSimPath = String(target.caminho || "");
      if (!safeSimPath.startsWith("simuladores/") || safeSimPath.includes("..")) {
        return reply({ error: "Caminho do ficheiro fora da pasta simuladores/." }, 400);
      }
      if (await fileExistsInRepo(ghOwner, ghRepo, baseHeadSha, ghPat, safeSimPath)) {
        treeItems.push({ path: safeSimPath, mode: "100644", type: "blob", sha: null });
      }

      const scope = isAdmin ? "mod" : "turma";
      const commit = await commitTreeChanges(
        ghOwner,
        ghRepo,
        ghBranch,
        ghPat,
        `chore(${scope}): remover simulador ${target.titulo || simId} (por ${profile.display_name})`,
        treeItems,
        baseHeadSha,
      );

      return reply({
        ok: true,
        deletedId: simId,
        deletedPath: target.caminho,
        ...commit,
      });
    }

    // ==================== ACTION: PUBLISH SIMULATOR ====================
    const uc = String(body?.uc || "").trim().toLowerCase();
    const testeFolder = String(body?.testeFolder || "").trim().toLowerCase();
    const filename = String(body?.filename || "").trim();
    const htmlContent = String(body?.htmlContent || "");
    const overwrite = Boolean(body?.overwrite);

    if (!/^[a-z0-9-]{2,20}$/.test(uc)) {
      return reply({ error: "Identificador da cadeira inválido (usa 2-20 letras/números sem espaços)." }, 400);
    }
    if (!/^[a-z0-9_-]{2,30}$/.test(testeFolder)) {
      return reply({ error: "Pasta do teste inválida (ex.: teste1, teste3, exame)." }, 400);
    }
    if (!/^[a-zA-Z0-9._-]+\.html$/.test(filename) || filename.includes("..")) {
      return reply({ error: "Nome do ficheiro inválido. Usa apenas letras, números, hífen, underscore e termina em .html." }, 400);
    }
    if (!htmlContent.trim() || htmlContent.length > 3_000_000) {
      return reply({ error: "Conteúdo HTML vazio ou superior a 3 MB." }, 400);
    }
    if (!isAdmin) {
      const forbiddenPortalRe = /(sb-eiglbnlnqchacdmhybwr|auth-token|window\.parent\.PortalDB|top\.localStorage|parent\.localStorage|\/functions\/v1\/publish-simulator)/i;
      if (forbiddenPortalRe.test(htmlContent)) {
        return reply({ error: "O ficheiro HTML contém referências internas do LTDIA Hub não permitidas." }, 400);
      }
    }

    const relPath = `simuladores/${uc}/${testeFolder}/${filename}`;
    const ucJsonPath = `data/${uc}.json`;
    const coursesJsonPath = "data/courses.json";

    const baseHeadSha = await getBranchHeadSha(ghOwner, ghRepo, ghBranch, ghPat);
    const [alreadyExists, existingUcListRaw, existingCoursesRaw] = await Promise.all([
      fileExistsInRepo(ghOwner, ghRepo, baseHeadSha, ghPat, relPath),
      readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, ucJsonPath),
      readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, coursesJsonPath),
    ]);

    const existingUcList = Array.isArray(existingUcListRaw) ? existingUcListRaw : [];
    const existingCourses = Array.isArray(existingCoursesRaw) ? existingCoursesRaw : [];

    const courseExists = existingCourses.some((c: any) => c?.id === uc);
    if (!courseExists && !isAdmin) {
      return reply({ error: "Apenas o moderador pode criar novas disciplinas." }, 403);
    }

    const prevSamePath = existingUcList.find((x: any) => x?.caminho === relPath);

    if (alreadyExists || prevSamePath) {
      const isOwner = Boolean(prevSamePath?.authorId && prevSamePath.authorId === userId);
      if (!isAdmin && !isOwner) {
        return reply(
          { error: `Já existe o ficheiro "${relPath}" publicado por outro colega. Altera o nome do ficheiro para não substituir o original.` },
          403,
        );
      }
      if (!overwrite) {
        return reply(
          { error: `Já existe o ficheiro "${relPath}". Ativa "Substituir se já existir" ou muda o nome do ficheiro.` },
          409,
        );
      }
    }

    const stem = filename.replace(/\.html$/i, "");
    const meta = body?.meta || {};

    const finalStorageKey = String(meta.storageKey || `sim_${makeSlug(uc)}_${makeSlug(stem)}`).trim();
    if (
      !/^[a-zA-Z0-9._-]{3,120}$/.test(finalStorageKey) ||
      /^(?:portal_|sb-|moodle_sim_dark_mode$)|auth-token/i.test(finalStorageKey)
    ) {
      return reply(
        { error: "Chave localStorage (STORAGE_KEY) inválida ou reservada pelo LTDIA Hub." },
        400,
      );
    }
    const otherCourseLists = await Promise.all(
      existingCourses
        .filter((c: any) => c?.id && c.id !== uc && c.ficheiro)
        .map((c: any) => readRepoJson(ghOwner, ghRepo, baseHeadSha, ghPat, String(c.ficheiro)).catch(() => [])),
    );
    const allCatalogEntries = [
      ...existingUcList,
      ...otherCourseLists.flatMap((list) => (Array.isArray(list) ? list : [])),
    ];
    const keyCollision = allCatalogEntries.find(
      (x: any) => x?.storageKey === finalStorageKey && x?.caminho !== relPath,
    );
    if (keyCollision) {
      return reply(
        {
          error: `A chave localStorage "${finalStorageKey}" já está em uso em "${keyCollision.titulo}". Altera a STORAGE_KEY no HTML antes de publicar para evitar misturar notas.`,
        },
        409,
      );
    }

    let finalId = String(meta.id || prevSamePath?.id || `${makeSlug(uc)}-${makeSlug(testeFolder)}-${makeSlug(stem)}`).trim();
    const otherIds = new Set(existingUcList.filter((x: any) => x?.caminho !== relPath).map((x: any) => x?.id));
    if (otherIds.has(finalId)) {
      let c = 2;
      while (otherIds.has(`${finalId}-${c}`)) c++;
      finalId = `${finalId}-${c}`;
    }

    let finalAuthorId = (isAdmin && prevSamePath?.authorId) ? prevSamePath.authorId : userId;
    let finalAuthorName = isAdmin
      ? String(meta.autor || profile.display_name || "Gabriel").trim()
      : String(profile.display_name || "Estudante").trim();

    if (isAdmin && typeof meta.authorId === "string" && meta.authorId.trim()) {
      const { data: pubMatched } = await adminClient
        .from("profiles")
        .select("id, display_name")
        .eq("id", meta.authorId.trim())
        .maybeSingle();
      if (pubMatched) {
        finalAuthorId = pubMatched.id;
        finalAuthorName = pubMatched.display_name || finalAuthorName;
      }
    }

    const allowedPubTipos = new Set(["Banco Oficial", "Treino", "Prática", "Exame"]);
    const pubTitulo = String(meta.titulo || stem).trim().slice(0, 180);
    const pubTeste = (String(meta.teste || testeFolder).trim() || "Geral").slice(0, 60);
    const pubUnidades = String(meta.unidades || "").trim().slice(0, 120);
    const rawPubTipo = String(meta.tipo || "Treino").trim();
    const pubTipo = allowedPubTipos.has(rawPubTipo) ? rawPubTipo : "Treino";
    if (pubTitulo.length < 2) {
      return reply({ error: "O título do simulador deve ter pelo menos 2 caracteres." }, 400);
    }

    const newEntry = {
      id: finalId,
      titulo: pubTitulo,
      teste: pubTeste,
      unidades: pubUnidades,
      tipo: pubTipo,
      autor: finalAuthorName,
      authorId: finalAuthorId,
      numPerguntas: Number.isFinite(Number(meta.numPerguntas)) ? Math.max(0, Math.round(Number(meta.numPerguntas))) : 0,
      caminho: relPath,
      storageKey: finalStorageKey,
      suportaDarkMode: Boolean(meta.suportaDarkMode),
    };

    const updatedUcList = prevSamePath
      ? existingUcList.map((x: any) => (x?.caminho === relPath ? newEntry : x))
      : [...existingUcList, newEntry];

    let updatedCourses: any[] | null = null;
    let newCourseObj: any = null;
    if (!courseExists) {
      const parsedNewCourse = validateCourseFields(
        {
          id: uc,
          sigla: body?.ucSigla || uc.toUpperCase(),
          nome: body?.ucNome || uc.toUpperCase(),
          semestre: body?.ucSemestre || "1.º Semestre",
          cor: body?.ucCor || "#2563eb",
        },
        true,
      );
      if ("error" in parsedNewCourse) {
        return reply({ error: parsedNewCourse.error }, 400);
      }
      newCourseObj = {
        id: parsedNewCourse.id,
        sigla: parsedNewCourse.sigla,
        nome: parsedNewCourse.nome,
        semestre: parsedNewCourse.semestre,
        cor: parsedNewCourse.cor,
        ficheiro: ucJsonPath,
      };
      updatedCourses = [...existingCourses, newCourseObj];
    }

    const [htmlBlobSha, ucJsonBlobSha, coursesBlobSha] = await Promise.all([
      createBlob(ghOwner, ghRepo, ghPat, htmlContent),
      createBlob(ghOwner, ghRepo, ghPat, JSON.stringify(updatedUcList, null, 2) + "\n"),
      updatedCourses
        ? createBlob(ghOwner, ghRepo, ghPat, JSON.stringify(updatedCourses, null, 2) + "\n")
        : Promise.resolve(null),
    ]);

    const treeItems: Array<{ path: string; mode: string; type: string; sha: string | null }> = [
      { path: relPath, mode: "100644", type: "blob", sha: htmlBlobSha },
      { path: ucJsonPath, mode: "100644", type: "blob", sha: ucJsonBlobSha },
    ];
    if (coursesBlobSha) {
      treeItems.push({ path: coursesJsonPath, mode: "100644", type: "blob", sha: coursesBlobSha });
    }

    const scope = isAdmin ? "mod" : "turma";
    const verb = alreadyExists ? "atualizar" : "publicar";
    const commitMsg = `${alreadyExists ? "chore" : "feat"}(${scope}): ${verb} ${newEntry.titulo} (${uc.toUpperCase()} · ${newEntry.teste}) por ${newEntry.autor}`;
    const commit = await commitTreeChanges(ghOwner, ghRepo, ghBranch, ghPat, commitMsg, treeItems, baseHeadSha);

    return reply({
      ok: true,
      path: relPath,
      simulator: newEntry,
      newCourse: newCourseObj,
      ...commit,
    });
  } catch (err: any) {
    const errStatus = typeof err?.httpStatus === "number" ? err.httpStatus : 500;
    return reply({ error: err?.message || "Erro interno na Edge Function." }, errStatus);
  }
});
