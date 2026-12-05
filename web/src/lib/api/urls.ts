import { apiBase, basePath, deploymentURL } from "../runtime-config";

export const apiURL = (path: string) => deploymentURL(path, apiBase || basePath);

export const brandingURL = (path: string) =>
  path.startsWith("/api/branding/") ? apiURL(path) : path;

export const filePath = (id: number) => `/api/attachments/${id}/download`;

export const fileURL = (id: number, inline = false) =>
  apiURL(filePath(id) + (inline ? "?inline=true" : ""));
