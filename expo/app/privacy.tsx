import { View } from "react-native";

import { FormScreen } from "@/components/rentlink/FormScreen";
import { SafetyNote, SectionTitle } from "@/components/rentlink/parts";
import { Text } from "@/components/ui/Text";
import { space } from "@/lib/theme";

const sections: { title: string; body: string }[] = [
  {
    title: "What RentLink keeps",
    body: "Your name, email address and, if you add it, your phone number. Homes you save, enquiries you send, reports you file and listings you create.",
  },
  {
    title: "Who sees it",
    body: "When you send an enquiry, that lister sees your message, name and phone number. A lister's phone number is shown only to signed-in people. RentLink reviewers can see listings, reports and account details to keep the marketplace safe.",
  },
  {
    title: "What RentLink does not do",
    body: "RentLink does not collect rent, deposits or booking fees, and does not guarantee that a lister's details are accurate. A Verified label appears only after a RentLink reviewer has checked the listing.",
  },
  {
    title: "Deleting your data",
    body: "You can delete your account at any time from the Account screen. Your profile, saved homes, enquiries, reports and listings are removed.",
  },
];

export default function PrivacyScreen() {
  return (
    <FormScreen gap={space.group}>
      <SafetyNote />
      {sections.map((section) => (
        <View key={section.title} className="gap-stack">
          <SectionTitle>{section.title}</SectionTitle>
          <Text className="text-[17px] leading-[24px] text-foreground">{section.body}</Text>
        </View>
      ))}
    </FormScreen>
  );
}
