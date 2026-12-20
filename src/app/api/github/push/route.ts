import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";

const DEFAULT_OWNER = "roryhotson-oss";
const DEFAULT_REPO = "wonderpals";

function cleanSegment(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().replace(/[^a-zA-Z0-9._-]/g, "");
  return cleaned || fallback;
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "WonderPals-GitHub-Push",
    "Content-Type": "application/json",
  };
}

export async function GET() {
  const envToken = Boolean(process.env.GITHUB_TOKEN || process.env.GH_TOKEN);
  return NextResponse.json(
    {
      envTokenConfigured: envToken,
      defaultOwner: DEFAULT_OWNER,
      defaultRepo: DEFAULT_REPO,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const rawToken =
      typeof body.token === "string" && body.token.trim()
        ? body.token.trim()
        : (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "").trim();

    if (!rawToken) {
      return NextResponse.json(
        {
          error:
            "A GitHub Personal Access Token is required to push. Paste a token with 'repo' permission above.",
        },
        { status: 400 },
      );
    }

    const requestedOwner = cleanSegment(body.owner, DEFAULT_OWNER);
    const repoName = cleanSegment(body.repo, DEFAULT_REPO);
    const isPrivate = Boolean(body.isPrivate);

    // 1. Verify token and fetch authenticated GitHub user
    const userRes = await fetch("https://api.github.com/user", {
      headers: githubHeaders(rawToken),
      signal: AbortSignal.timeout(15000),
    });

    if (!userRes.ok) {
      return NextResponse.json(
        {
          error:
            "GitHub rejected that token (HTTP " +
            userRes.status +
            "). Create a Personal Access Token on GitHub with 'repo' scope and try again.",
        },
        { status: 401 },
      );
    }

    const ghUser = (await userRes.json()) as { login: string; html_url: string };
    let targetOwner = requestedOwner;

    // If requested owner differs from the token's user, check if it's a valid org; otherwise push to the token user's account
    if (targetOwner.toLowerCase() !== ghUser.login.toLowerCase()) {
      const orgCheck = await fetch(`https://api.github.com/orgs/${targetOwner}`, {
        headers: githubHeaders(rawToken),
        signal: AbortSignal.timeout(10000),
      });
      if (!orgCheck.ok) {
        targetOwner = ghUser.login;
      }
    } else {
      targetOwner = ghUser.login;
    }

    // 2. Check if repository exists; create it if missing
    const repoCheck = await fetch(`https://api.github.com/repos/${targetOwner}/${repoName}`, {
      headers: githubHeaders(rawToken),
      signal: AbortSignal.timeout(15000),
    });

    let createdRepo = false;
    if (repoCheck.status === 404) {
      const createUrl =
        targetOwner.toLowerCase() === ghUser.login.toLowerCase()
          ? "https://api.github.com/user/repos"
          : `https://api.github.com/orgs/${targetOwner}/repos`;

      const createRes = await fetch(createUrl, {
        method: "POST",
        headers: githubHeaders(rawToken),
        body: JSON.stringify({
          name: repoName,
          description:
            "WonderPals — Voice-first safe AI learning companion for kids ages 5–15 (Next.js + PostgreSQL)",
          private: isPrivate,
          auto_init: false,
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (!createRes.ok) {
        const errBody = (await createRes.json().catch(() => ({}))) as { message?: string };
        return NextResponse.json(
          {
            error:
              `Could not create repository ${targetOwner}/${repoName}: ` +
              (errBody.message ?? `HTTP ${createRes.status}`) +
              ". Make sure your token has 'repo' (classic) or 'Administration: Read & Write' + 'Contents: Read & Write' permissions.",
          },
          { status: 403 },
        );
      }
      createdRepo = true;
    } else if (!repoCheck.ok) {
      return NextResponse.json(
        { error: `Could not access ${targetOwner}/${repoName} (HTTP ${repoCheck.status}).` },
        { status: 403 },
      );
    }

    // 3. Push HEAD to refs/heads/main using ephemeral env-only HTTP Authorization header (never saved to disk)
    const remoteUrl = `https://github.com/${targetOwner}/${repoName}.git`;
    const basicAuth = Buffer.from(`x-access-token:${rawToken}`).toString("base64");

    await execFileAsync(
      "git",
      ["push", "--force", remoteUrl, "HEAD:refs/heads/main"],
      {
        cwd: process.cwd(),
        timeout: 60000,
        env: {
          ...process.env,
          GIT_TERMINAL_PROMPT: "0",
          GIT_CONFIG_COUNT: "1",
          GIT_CONFIG_KEY_0: "http.https://github.com/.extraheader",
          GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${basicAuth}`,
        },
      },
    );

    // Keep clean remote URL configured locally (no credentials)
    await execFileAsync("git", ["remote", "set-url", "origin", remoteUrl], {
      cwd: process.cwd(),
    }).catch(() =>
      execFileAsync("git", ["remote", "add", "origin", remoteUrl], {
        cwd: process.cwd(),
      }).catch(() => {}),
    );

    const repoUrl = `https://github.com/${targetOwner}/${repoName}`;
    const vercelDeployUrl = `https://vercel.com/new/clone?repository-url=${encodeURIComponent(repoUrl)}&env=DATABASE_URL&envDescription=${encodeURIComponent("PostgreSQL connection string (e.g. from Neon or Supabase)")}`;

    return NextResponse.json({
      ok: true,
      createdRepo,
      authenticatedAs: ghUser.login,
      owner: targetOwner,
      repo: repoName,
      branch: "main",
      repoUrl,
      vercelDeployUrl,
    });
  } catch (cause) {
    const errObj = cause as { message?: string; stderr?: string };
    const rawMsg = [errObj?.stderr, errObj?.message].filter(Boolean).join(" — ") || "Git push failed";
    // Scrub any accidental header text just in case
    const safeMsg = rawMsg
      .replace(/basic\s+[A-Za-z0-9+/=]+/gi, "[redacted]")
      .replace(/gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+/g, "[redacted]")
      .slice(0, 350);
    return NextResponse.json(
      { error: `Git push failed: ${safeMsg}` },
      { status: 500 },
    );
  }
}
