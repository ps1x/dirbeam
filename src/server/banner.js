import pc from "picocolors";
import { localAddresses } from "./utils.js";
import { VERSION } from "./version.js";

export async function banner({ root, host, port, pin, qrEnabled = true }) {
  const local = `http://localhost:${port}`;
  const addresses = host === "0.0.0.0" ? localAddresses() : [host];
  const network = addresses[0] ? `http://${addresses[0]}:${port}` : local;
  console.log(`\n${pc.bold(pc.cyan("  dirbeam"))} ${pc.dim(`v${VERSION}`)}\n`);
  console.log(`  ${pc.dim("Folder")}   ${root}`);
  console.log(`  ${pc.dim("Local")}    ${pc.green(local)}`);
  console.log(`  ${pc.dim("Network")}  ${pc.green(network)}`);
  if (pin) console.log(`  ${pc.dim("PIN")}      ${pc.bold(pc.yellow(pin))}`);
  console.log(`\n  ${pc.dim("Press Ctrl+C to stop")}\n`);
  if (qrEnabled) {
    const { default: qr } = await import("qrcode-terminal");
    qr.generate(network, { small: true }, (code) => console.log(code));
  }
  return { local, network };
}
