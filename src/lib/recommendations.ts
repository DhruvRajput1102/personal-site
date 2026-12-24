export type RecommendationRelation =
  | "Teammate"
  | "Senior"
  | "Lead"
  | "Manager"
  | "Director"
  | "Colleague";

export interface Recommendation {
  id: string;
  name: string;
  initials: string;
  company?: string;
  relation: RecommendationRelation;
  linkedinUrl: string;
  quote: string;
  highlight: string;
}

export const RECOMMENDATIONS: Recommendation[] = [
  {
    id: "aakash-patel",
    name: "Aakash Patel",
    initials: "AP",
    company: "Thomson Reuters",
    relation: "Teammate",
    linkedinUrl: "https://www.linkedin.com/in/aakash-patel-sct1/",
    quote:
      "Working with Dhruv was a great experience, as he consistently brought passion and enthusiasm to everything we did. Dhruv always stayed calm and composed, even when facing challenging tasks or situations, and his attention to detail ensured high-quality work every time.\n\nWhat truly stood out was how quickly he could learn new things and adapt to changes. His ability to pick up new skills, combined with his dedication and focus, made him a key contributor to our team.\n\nI highly recommend Dhruv, his work ethic and calm demeanor will be a huge benefit to any team.",
    highlight:
      "Dhruv always stayed calm and composed, even when facing challenging tasks or situations, and his attention to detail ensured high-quality work every time.",
  },
  {
    id: "mahima-saji",
    name: "Mahima Saji",
    initials: "MS",
    company: "Thomson Reuters",
    relation: "Teammate",
    linkedinUrl: "https://www.linkedin.com/in/mahima-saji-068564152/",
    quote:
      "I had the pleasure of working with Dhruv as a Product Support Analyst at Thomson Reuters. Dhruv excels in troubleshooting complex issues and providing clear, effective solutions. His deep technical knowledge, combined with excellent communication skills, makes him a standout professional in this field.\n\nDhruv consistently delivers exceptional customer support and is a valuable team player. I highly recommend Dhruv for any role requiring technical expertise and outstanding client service.",
    highlight:
      "Dhruv excels in troubleshooting complex issues and providing clear, effective solutions. His deep technical knowledge, combined with excellent communication skills, makes him a standout professional.",
  },
];
