import { apiBase, basePath, deploymentURL } from "../runtime-config";

export const apiURL = (path: string) => deploymentURL(path, apiBase || basePath);

export const brandingURL = (path: string) =>
  path.startsWith("/api/branding/") ? apiURL(path) : path;

export const fileURL = (id: number, inline = false) =>
  apiURL(`/api/attachments/${id}/download${inline ? "?inline=true" : ""}`);
