export interface EducationEntry {
  title: string;
  detail?: string;
}

export type EducationPage =
  | { label: string; kind: "list"; items: string[] }
  | { label: string; kind: "text"; text: string }
  | { label: string; kind: "ranked"; lead: string[]; rest: string[] }
  | { label?: undefined; kind: "entries"; entries: EducationEntry[] };

export interface EducationItem {
  id: string;
  verticalLabel: string;
  title: string;
  subtitle?: string;
  date?: string;
  pages: [EducationPage, EducationPage];
}

export const educationSection = {
  title: "Education & involvement",
  labels: {
    previousCard: "Previous card",
    nextCard: "Next card",
    jumpTo: "Jump to",
  },
};

export const educationData: EducationItem[] = [
  {
    id: "academic-degree",
    verticalLabel: "Degree",
    title: "Ball State University",
    subtitle:
      "B.S. Computer Science, concentration in Web & Mobile App Development",
    date: "Spring 2026",
    pages: [
      {
        label: "Focus areas",
        kind: "list",
        items: [
          "Designing relational schemas and writing SQL and NoSQL queries",
          "Building back ends that serve web and mobile clients",
          "Usability testing and redesigning from the results",
          "Network programming and security, including encryption and authentication",
        ],
      },
      {
        label: "Senior capstone",
        kind: "text",
        text: "Software Engineering 1 and 2: two semesters building software for a real client, run in seven sprints with planning and reviews, from discovery with the sponsor to a delivered product.",
      },
    ],
  },
  {
    id: "academic-coursework",
    verticalLabel: "Coursework",
    title: "Computer science curriculum",
    pages: [
      {
        label: "Core",
        kind: "list",
        items: [
          "Data Structures & Algorithms",
          "Computer Networks & Distributed Systems",
          "Database Systems",
          "Software Engineering (React Native)",
          "Cybersecurity",
          "Ethics in Computing",
        ],
      },
      {
        label: "Web & mobile",
        kind: "list",
        items: [
          "Full-Stack Web Development",
          "Human-Computer Interaction",
          "Advanced Web Technologies & APIs",
        ],
      },
    ],
  },
  {
    id: "technical-toolchain",
    verticalLabel: "Tech stack",
    title: "Languages & tools",
    pages: [
      {
        label: "Languages",
        kind: "ranked",
        lead: ["TypeScript", "JavaScript"],
        rest: ["SQL", "Java", "Python", "C/C++", "C#"],
      },
      {
        label: "Frameworks & tools",
        kind: "ranked",
        lead: [
          "React",
          "Next.js",
          "React Native",
          "Expo",
          "Tailwind CSS",
          "Node.js",
          "Git",
        ],
        rest: [
          "Jest",
          "React Testing Library",
          "Express.js",
          "MongoDB",
          "PostgreSQL",
          "Docker",
          "Figma",
          "Xcode",
          "Android Studio",
          "GraphQL",
        ],
      },
    ],
  },
  {
    id: "honors-involvement",
    verticalLabel: "Involvement",
    title: "Honors & involvement",
    pages: [
      {
        kind: "entries",
        entries: [
          {
            title: "Honors College",
            detail:
              "Graduated with an Honors diploma: interdisciplinary courses in history, culture and science, with my senior capstone as the Honors project.",
          },
          { title: "Dean's List recipient" },
        ],
      },
      {
        kind: "entries",
        entries: [
          {
            title: "Honors colloquia",
            detail:
              "Two discussion seminars: Afrofuturism, and Contemporary Native American History, Art, and Culture.",
          },
          {
            title: "Global Harmony",
            detail: "Event coordinator and peer tutor.",
          },
        ],
      },
    ],
  },
];
