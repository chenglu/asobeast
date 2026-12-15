import { WEB_CHINESE } from "@asobeast/shared";

export const WORKSPACE_NOUN =
  process.env.NEXT_PUBLIC_WEB_EDITION === WEB_CHINESE ? "工作区" : "workspace";

export const adminSearchLabel = (noun: string) => `Search ${noun}s`;
