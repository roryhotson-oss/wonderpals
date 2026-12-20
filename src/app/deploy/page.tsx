import { DeployClient } from "@/components/DeployClient";

export const dynamic = "force-dynamic";

export default function DeployPage() {
  const envTokenConfigured = Boolean(process.env.GITHUB_TOKEN || process.env.GH_TOKEN);
  return <DeployClient envTokenConfigured={envTokenConfigured} />;
}
