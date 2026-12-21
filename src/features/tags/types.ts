export interface TagInput {
  name: string;
  color: string;
}

export interface TagUsageSummary {
  transactions: number;
  total: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  archived: boolean;
  usage: TagUsageSummary;
}

export interface TagsPageData {
  tags: Tag[];
  archivedTags: Tag[];
}

export type DeleteTagResult =
  | { mode: "deleted"; usage: TagUsageSummary }
  | { mode: "archived"; usage: TagUsageSummary };
