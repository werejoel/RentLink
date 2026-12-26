import type { AndroidSymbol, SFSymbol } from "expo-symbols";

// The app's places, most used first. Both tab layouts map over this list.
export const tabs: { name: string; title: string; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol }[] = [
  { name: "index", title: "Explore", sf: { default: "magnifyingglass", selected: "magnifyingglass" }, md: "search" },
  { name: "map", title: "Map", sf: { default: "map", selected: "map.fill" }, md: "map" },
  { name: "saved", title: "Saved", sf: { default: "heart", selected: "heart.fill" }, md: "favorite" },
  { name: "enquiries", title: "Enquiries", sf: { default: "message", selected: "message.fill" }, md: "chat_bubble" },
  { name: "my-properties", title: "My Listings", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "account", title: "Account", sf: { default: "person", selected: "person.fill" }, md: "person" },
];
