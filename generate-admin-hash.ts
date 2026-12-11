

import { hashPassword } from "./src/lib/auth";
import { createInterface } from "node:readline/promises";

async function main() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const password = await rl.question(
      "Nueva contraseña del administrador: "
    );

    if (!password) {
      throw new Error("La contraseña no puede estar vacía.");
    }

    const hash = hashPassword(password);

    console.log("\nHASH GENERADO:\n");
    console.log(hash);
  } finally {
    rl.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
