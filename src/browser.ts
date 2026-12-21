import { Dashboard } from "./ui/handlers";

const dashboard = new Dashboard(document, window.fetch.bind(window));

void dashboard.start();