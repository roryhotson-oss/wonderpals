import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["archive", "--format=zip", "--prefix=wonderpals/", "HEAD"],
      {
        cwd: process.cwd(),
        encoding: "buffer",
        maxBuffer: 50 * 1024 * 1024,
      },
    );
    const bytes = new Uint8Array(stdout);
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="wonderpals.zip"',
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "Could not create repository zip archive." },
      { status: 500 },
    );
  }
}
