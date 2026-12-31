import colors from "../../design/system-colors.css?url";
import reports from "../admin/reports/reports.css?url";
import users from "../admin/users.css?url";
import agents from "../agents/agents.css?url";
import cast from "../agents/cast/cast.css?url";
import scenes from "../agents/cast/scenes/scenes.css?url";
import chat from "../agents/chat/chat.css?url";
import clock from "../agents/editor/clock.css?url";
import editor from "../agents/editor/editor.css?url";
import studio from "../agents/flower/studio.css?url";
import home from "../agents/home/home.css?url";
import assistant from "../assistant/assistant.css?url";
import voice from "../voice/voice.css?url";
import dashboard from "./dashboard.css?url";
import motion from "./motion.css?url";
import panel from "./panel.css?url";
import settings from "./settings.css?url";
import sidebar from "./sidebar.css?url";

// Keep cascade order explicit and let Vite track each stylesheet directly.
export const panelStyles = [
  agents,
  studio,
  cast,
  scenes,
  colors,
  sidebar,
  dashboard,
  assistant,
  voice,
  chat,
  settings,
  users,
  reports,
  panel,
  home,
  editor,
  clock,
  motion,
].map((href) => ({ rel: "stylesheet", href }));
