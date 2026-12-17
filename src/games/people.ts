export const PEOPLE = ["Mia", "Dev", "Zoya", "Sam", "Tara", "Omar", "Leela", "Ben"];

export const joinNames = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
