import {
  demoGroups,
  demoProfile,
  seedContacts,
  seedPhotos,
  seedProperties,
} from "@/lib/demo-data";
import type { Contact, Group, Profile, Property, PropertyPhoto } from "@/lib/types";

type DemoState = {
  profile: Profile;
  groups: Group[];
  contacts: Contact[];
  properties: Property[];
  photos: PropertyPhoto[];
};

const globalStore = globalThis as typeof globalThis & { __northlineDemo?: DemoState };

function freshState(): DemoState {
  return {
    profile: { ...demoProfile },
    groups: demoGroups.map((group) => ({ ...group })),
    contacts: seedContacts(),
    properties: seedProperties(),
    photos: seedPhotos(),
  };
}

export function getDemoState() {
  if (!globalStore.__northlineDemo) {
    globalStore.__northlineDemo = freshState();
  }
  return globalStore.__northlineDemo;
}
