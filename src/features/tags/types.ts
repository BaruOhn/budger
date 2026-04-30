export interface Tag {
  id: string;
  name: string;
  color?: string; // Štítky často rozlišujeme barvou
}

export interface TagsPageData {
  tags: Tag[];
}