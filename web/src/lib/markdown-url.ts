import { apiURL } from "@/lib/api/urls";
import { defaultUrlTransform, type UrlTransform } from "react-markdown";

export const markdownURL: UrlTransform = (url, property, node) => {
  if (!/^(?:\.\/|\/)?api\//.test(url)) return defaultUrlTransform(url);

  const target = new URL(apiURL(url));
  if (
    property === "src" &&
    node.tagName === "img" &&
    /^(?:\.\/|\/)?api\/attachments\/\d+\/download(?:[?#]|$)/.test(url)
  ) {
    target.searchParams.set("inline", "true");
  }
  return defaultUrlTransform(target.href);
};
