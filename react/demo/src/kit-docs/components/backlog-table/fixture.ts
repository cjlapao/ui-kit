import type { BacklogItem, BacklogSchema } from "@cjlapao/ui-kit";

export const schema: BacklogSchema = {
  root: ["epic"],
  types: {
    epic: { label: "Epic", tone: "purple", icon: "Rocket", children: ["feature", "story"] },
    feature: { label: "Feature", tone: "blue", icon: "Star", children: ["story", "task"] },
    story: { label: "User story", tone: "green", icon: "Book", children: [] },
    task: { label: "Task", tone: "amber", icon: "Task", children: [] },
  },
};
export const initialItems: BacklogItem[] = [
  // Priorities spread over the five rungs, with one item left unranked and one
  // saying "none" outright, so the column and its filter show both.
  { id: "101", type: "epic", title: "Customer onboarding", popover: "Help new customers create an account and get started.", state: "In progress", stateTone: "blue", priority: "high", assignee: { name: "Maya Chen", tone: "purple" }, iteration: "Q1 2027", children: [
    { id: "128", type: "feature", title: "Account setup", popover: "Registration and verification for new accounts.", state: "In progress", stateTone: "blue", priority: "urgent", assignee: { name: "Alex Kim" }, iteration: "Sprint 04", children: [
      { id: "204", type: "task", title: "Create registration form", popover: "Build and validate the registration form.", state: "Done", stateTone: "green", priority: "medium", assignee: { name: "Alex Kim" }, iteration: "Sprint 04" },
      { id: "205", type: "task", title: "Add email verification", popover: "Send a verification link after registration.", state: "Active", stateTone: "amber", priority: "low", assignee: { name: "Sam Lee", tone: "purple" }, iteration: "Sprint 04" },
    ] },
    { id: "133", type: "feature", title: "Guided first run", popover: "Guide customers through their first session.", state: "New", assignee: { name: "Maya Chen", tone: "purple" }, iteration: "Sprint 05", children: [
      { id: "206", type: "story", title: "Welcome new members", popover: "Show a welcome message after the first sign-in.", state: "New", priority: "none", assignee: { name: "Maya Chen", tone: "purple" }, iteration: "Sprint 05" },
    ] },
  ] },
  { id: "102", type: "epic", title: "Platform reliability", popover: "Improve service availability and recovery.", state: "New", priority: "medium", assignee: { name: "Jordan Lee", tone: "green" }, iteration: "Q2 2027" },
];
