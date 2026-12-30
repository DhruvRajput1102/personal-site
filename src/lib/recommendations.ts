export interface Recommendation {
  id: string;
  name: string;
  initials: string;
  position: string;
  company: string;
  relationship?: string;
  linkedinUrl: string;
  quote: string;
  highlight: string;
}

export const RECOMMENDATIONS: Recommendation[] = [
  {
    id: "cassandra-tsao",
    name: "Cassandra Tsao",
    initials: "CT",
    position: "Supervisor, Client Services",
    company: "Bayshore Specialty Rx",
    relationship: "Managed Dhruv directly at Bayshore Specialty Rx",
    linkedinUrl: "https://www.linkedin.com/in/cassandra-m-tsao/",
    quote:
      "I've had the pleasure of working closely with Dhruv for the past 2–3 years, and he's been a great asset to our team. He brings a wealth of knowledge and experience, and he's always someone you can count on when you need help.\n\nOne example that really stands out was when we took on a new contract in 2024. Dhruv played a significant role in rebuilding our processes to support the transition and ensure the team could operate effectively. What speaks to the quality of his work is that many of the processes he helped put in place are still being used today. He also took the time to train and support team members, making sure everyone felt comfortable with the new processes.\n\nWhat I particularly appreciate about Dhruv is that even after his recent promotion, he continues to make time to share his knowledge and provide valuable feedback on my team's processes. Despite taking on new responsibilities, he remains invested in the team's success and is always willing to offer help wherever needed.\n\nDhruv is someone I can confidently rely on to get things done and, more importantly, get them done well. He's a great team player and someone who genuinely makes a difference to the people he works with.",
    highlight:
      "Dhruv played a significant role in rebuilding our processes to support the transition and ensure the team could operate effectively. What speaks to the quality of his work is that many of the processes he helped put in place are still being used today.",
  },
  {
    id: "rachel-shang",
    name: "Rachel Shang",
    initials: "RS",
    position: "NAV Application Manager",
    company: "Bayshore Specialty Rx",
    relationship: "Senior stakeholder to Dhruv on the WMS, NAV, and billing UAT project",
    linkedinUrl: "https://www.linkedin.com/in/rachel-shang-3a02a312/",
    quote:
      "I had the pleasure of working with Dhruv on the WMS project and was impressed by his analytical skills, attention to detail, and strong sense of ownership.\n\nDhruv played an important role in translating complex operational business rules into comprehensive, testable WMS scenarios. He actively participated in project discussions and consistently provided valuable insights during requirements-gathering sessions. He demonstrated a solid understanding of end-to-end business processes, from intake and pharmacy operations to warehouse picking.\n\nHis contributions to end-to-end and regression testing across WMS, NAV, and billing workflows helped ensure system quality and alignment with business requirements. He was also diligent in tracking defects, coordinating retesting, and following issues through to resolution and closure.\n\nWhat I particularly appreciated about Dhruv was his collaborative approach, commitment to quality, and ability to bridge the gap between business requirements and technical solutions.\n\nDhruv is a dedicated, knowledgeable, and reliable professional who would be a valuable asset to any team. I would highly recommend him and welcome the opportunity to work with him again.",
    highlight:
      "I had the pleasure of working with Dhruv on the WMS project and was impressed by his analytical skills, attention to detail, and strong sense of ownership. Dhruv played an important role in translating complex operational business rules into comprehensive, testable WMS scenarios.",
  },
  {
    id: "mahima-saji",
    name: "Mahima Saji",
    initials: "MS",
    position: "Senior Implementation Consultant",
    company: "Thomson Reuters",
    relationship: "Worked with Dhruv on the Product Support team at Thomson Reuters",
    linkedinUrl: "https://www.linkedin.com/in/mahima-saji-068564152/",
    quote:
      "I had the pleasure of working with Dhruv as a Product Support Analyst at Thomson Reuters. Dhruv excels in troubleshooting complex issues and providing clear, effective solutions. His deep technical knowledge, combined with excellent communication skills, makes him a standout professional in this field.\n\nDhruv consistently delivers exceptional customer support and is a valuable team player. I highly recommend Dhruv for any role requiring technical expertise and outstanding client service.",
    highlight:
      "Dhruv excels in troubleshooting complex issues and providing clear, effective solutions. His deep technical knowledge, combined with excellent communication skills, makes him a standout professional.",
  },
  {
    id: "aakash-patel",
    name: "Aakash Patel",
    initials: "AP",
    position: "Application Technician",
    company: "Thomson Reuters",
    relationship: "Worked with Dhruv on the same team at Thomson Reuters",
    linkedinUrl: "https://www.linkedin.com/in/aakash-patel-sct1/",
    quote:
      "Working with Dhruv was a great experience, as he consistently brought passion and enthusiasm to everything we did. Dhruv always stayed calm and composed, even when facing challenging tasks or situations, and his attention to detail ensured high-quality work every time.\n\nWhat truly stood out was how quickly he could learn new things and adapt to changes. His ability to pick up new skills, combined with his dedication and focus, made him a key contributor to our team.\n\nI highly recommend Dhruv, his work ethic and calm demeanor will be a huge benefit to any team.",
    highlight:
      "Dhruv always stayed calm and composed, even when facing challenging tasks or situations, and his attention to detail ensured high-quality work every time.",
  },
];
