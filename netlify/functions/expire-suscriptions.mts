
import type { Config } from "@netlify/functions";
import { pruneExpiredData } from "../../src/lib/prune-server";

export default async function () {
  try {
    const result = await pruneExpiredData();

    console.log("Ditta: limpieza programada completada", result);

    return new Response(
      JSON.stringify({ ok: true, ...result }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.error("Ditta: error en la limpieza programada", error);
    throw error;
  }
}

export const config: Config = {
  schedule: "0 6 * * *",
};
