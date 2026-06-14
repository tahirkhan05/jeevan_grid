import { app } from "./app";
import { env } from "./config/env";

app.listen(env.PORT, () => {
  console.log(`health-intelligence-backend listening on port ${env.PORT}`);
});
