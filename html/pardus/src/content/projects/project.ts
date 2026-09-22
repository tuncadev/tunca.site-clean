export type ProjectLink = {
  label: string;
  href: string;
};

export type ProjectRecord = {
  slug: string;
  title: string;
  summary: string;
  year: number;
  role: string;
  technologies: string[];
  outcomes: string[];
  featured: boolean;
  cover: {
    src: string;
    alt: string;
  };
  links?: ProjectLink[];
};
