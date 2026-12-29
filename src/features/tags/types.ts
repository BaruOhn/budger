export interface TagInput {
  name: string;
  color: string;
}

export interface TagUsageSummary {
  transactions: number;
  total: number;
}

// Štítek k zobrazení a výběru. Archivovaný zůstává u záznamů, které ho už mají.
export interface TagOption {
  id: string;
  name: string;
  color: string;
  archived: boolean;
}

// Štítek v Nastavení s počty použití.
export interface Tag extends TagOption {
  usage: TagUsageSummary;
}

export interface TagsPageData {
  tags: Tag[];
  archivedTags: Tag[];
}

export type DeleteTagResult =
  | { mode: "deleted"; usage: TagUsageSummary }
  | { mode: "archived"; usage: TagUsageSummary };
