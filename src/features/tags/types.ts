export interface TagUsageSummary {
  transactions: number;
  importRows: number;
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
  /**
   * Aktivní štítky.
   *
   * Název `tags` zatím zachováváme,
   * aby současné UI dál fungovalo.
   */
  tags: Tag[];

  archivedTags: Tag[];
}

export type DeleteTagResult =
  | {
      mode: "deleted";
      usage: TagUsageSummary;
    }
  | {
      mode: "archived";
      usage: TagUsageSummary;
    };