import { connect } from "./connect.js";
import app from "./app.js";
await connect();
const port = process.env.PORT || 5000;
app.listen(port, () => console.log("ApplyFlow API listening on", port));
