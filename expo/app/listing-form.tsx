import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { SegmentedControl, Stepper } from "@/components/native";
import { FormScreen } from "@/components/rentlink/FormScreen";
import { Chip, Field, LoadError, SectionTitle } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { ApiError, createProperty, deleteProperty, getProperty, updateProperty } from "@/lib/api.gen";
import { groupThousands, parseUgx, propertyTypes, type PropertyTypeValue, statusLabel, typeLabel } from "@/lib/format";
import { space } from "@/lib/theme";

const commonAmenities = ["Parking", "Security guard", "Water included", "Prepaid Yaka", "Furnished", "Wi-Fi", "Garden", "Balcony", "Own compound", "Backup generator"];
const districts = ["Kampala", "Wakiso", "Mukono", "Jinja"];
const live = ["available", "reserved", "occupied"] as const;
type Live = (typeof live)[number];

export default function ListingFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { me } = useAccount();
  const toast = useToast();
  const [phase, setPhase] = useState<"loading" | "ready" | "failed">(id ? "loading" : "ready");
  const [status, setStatus] = useState<string>("new");
  const [liveStatus, setLiveStatus] = useState<Live>("available");
  const [title, setTitle] = useState("");
  const [type, setType] = useState<PropertyTypeValue>("apartment");
  const [rent, setRent] = useState("");
  const [bedrooms, setBedrooms] = useState(1);
  const [bathrooms, setBathrooms] = useState(1);
  const [district, setDistrict] = useState("Kampala");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [errors, setErrors] = useState<{ title?: string; rent?: string; area?: string; district?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setPhase("loading");
    getProperty({ id })
      .then((home) => {
        if (cancelled) return;
        setStatus(home.status);
        if ((live as readonly string[]).includes(home.status)) setLiveStatus(home.status as Live);
        setTitle(home.title);
        if ((propertyTypes as readonly string[]).includes(home.propertyType)) setType(home.propertyType as PropertyTypeValue);
        setRent(groupThousands(home.priceUgx));
        setBedrooms(home.bedrooms);
        setBathrooms(home.bathrooms);
        setDistrict(home.district);
        setArea(home.area);
        setAddress(home.address);
        setDescription(home.description);
        setAmenities(home.amenities);
        setPhone(home.contactPhone ?? "");
        setPhase("ready");
      })
      .catch(() => {
        if (!cancelled) setPhase("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const isLive = (live as readonly string[]).includes(status);
  const canSubmitForReview = status === "new" || status === "draft" || status === "rejected";

  const save = async (submit: boolean) => {
    const priceUgx = parseUgx(rent);
    const next: typeof errors = {};
    if (title.trim().length < 3) next.title = "Give the listing a title of at least 3 characters.";
    if (priceUgx === null) next.rent = "Enter the monthly rent in shillings, like 850,000.";
    if (area.trim().length < 2) next.area = "Enter the area, like Ntinda or Kira.";
    if (district.trim().length < 2) next.district = "Enter the district.";
    setErrors(next);
    if (Object.keys(next).length > 0 || priceUgx === null) return;
    const fields = {
      title: title.trim(),
      description: description.trim(),
      propertyType: type,
      priceUgx,
      bedrooms,
      bathrooms,
      address: address.trim(),
      area: area.trim(),
      district: district.trim(),
      amenities,
      contactPhone: phone.trim() || null,
    };
    setBusy(true);
    try {
      if (!id) {
        await createProperty({ ...fields, submit });
      } else if (isLive) {
        await updateProperty({ id, ...fields, status: liveStatus });
      } else if (canSubmitForReview) {
        await updateProperty({ id, ...fields, status: submit ? "under_review" : "draft" });
      } else {
        await updateProperty({ id, ...fields });
      }
      toast.show({ message: submit && canSubmitForReview ? "Sent for review" : "Listing saved", symbol: "checkmark.circle" });
      router.back();
    } catch (e) {
      setErrors({
        form:
          e instanceof ApiError && e.status === 403
            ? "Your account can't make this change. Only landlords and agents can list, and only on their own listings."
            : "The listing wasn't saved. Check your connection and try again; what you typed is still here.",
      });
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!id) return;
    if (!confirmRemove) {
      setConfirmRemove(true);
      return;
    }
    setBusy(true);
    try {
      await deleteProperty({ id });
      toast.show({ message: "Listing removed" });
      router.dismissTo("/my-listings");
    } catch {
      setErrors({ form: "The listing wasn't removed. Check your connection and try again." });
      setBusy(false);
    }
  };

  const toggleAmenity = (name: string) =>
    setAmenities((list) => (list.includes(name) ? list.filter((a) => a !== name) : [...list, name]));
  const amenityChoices = [...commonAmenities, ...amenities.filter((a) => !commonAmenities.includes(a))];

  if (phase !== "ready") {
    return (
      <FormScreen>
        <Stack.Screen options={{ title: "Edit listing" }} />
        {phase === "failed" ? (
          <LoadError what="this listing" onRetry={() => setAttempt((n) => n + 1)} />
        ) : (
          <View className="gap-inset">
            <View className="h-[48px] rounded-control bg-muted" />
            <View className="h-[48px] rounded-control bg-muted" />
            <View className="h-[120px] rounded-control bg-muted" />
          </View>
        )}
      </FormScreen>
    );
  }

  return (
    <FormScreen gap={space.group}>
      <Stack.Screen options={{ title: id ? "Edit listing" : "New listing" }} />

      {id ? (
        <View className="gap-item">
          {isLive ? (
            <>
              <SectionTitle>Availability</SectionTitle>
              <SegmentedControl options={live.map((value) => ({ label: statusLabel(value), value }))} value={liveStatus} onChange={setLiveStatus} />
              <Text className="text-[13px] text-muted-foreground">Only Available listings appear in search.</Text>
            </>
          ) : (
            <Text className="text-[15px] text-muted-foreground">Status: {statusLabel(status)}</Text>
          )}
        </View>
      ) : null}

      <View className="gap-inset">
        <Field label="Title" value={title} onChangeText={setTitle} error={errors.title} maxLength={120} placeholder="e.g. 2-bedroom apartment in Ntinda" />
        <View className="gap-stack">
          <Text className="text-[15px] font-semibold text-foreground">Type</Text>
          <View className="flex-row flex-wrap gap-stack">
            {propertyTypes.map((value) => (
              <Chip key={value} label={typeLabel(value)} selected={type === value} onPress={() => setType(value)} />
            ))}
          </View>
        </View>
        <Field
          label="Rent per month (UGX)"
          value={rent}
          onChangeText={setRent}
          error={errors.rent}
          keyboardType="numbers-and-punctuation"
          placeholder="850,000"
        />
        <Stepper label="Bedrooms" value={bedrooms} min={0} max={30} onChange={setBedrooms} />
        <Stepper label="Bathrooms" value={bathrooms} min={0} max={30} onChange={setBathrooms} />
      </View>

      <View className="gap-inset">
        <SectionTitle>Location</SectionTitle>
        <View className="flex-row flex-wrap gap-stack">
          {districts.map((name) => (
            <Chip key={name} label={name} selected={district === name} onPress={() => setDistrict(name)} />
          ))}
        </View>
        <Field label="District" value={district} onChangeText={setDistrict} error={errors.district} maxLength={80} />
        <Field label="Area" value={area} onChangeText={setArea} error={errors.area} maxLength={80} placeholder="e.g. Ntinda" />
        <Field label="Street or landmark (optional)" value={address} onChangeText={setAddress} maxLength={200} />
      </View>

      <View className="gap-inset">
        <SectionTitle>Details</SectionTitle>
        <Field
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={4000}
          textAlignVertical="top"
          className="min-h-[120px]"
          placeholder="Rooms, compound, what is included in the rent"
        />
        <View className="gap-stack">
          <Text className="text-[15px] font-semibold text-foreground">What it has</Text>
          <View className="flex-row flex-wrap gap-stack">
            {amenityChoices.map((name) => (
              <Chip key={name} label={name} selected={amenities.includes(name)} onPress={() => toggleAmenity(name)} />
            ))}
          </View>
        </View>
        <Field
          label="Contact phone (optional)"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+256 7XX XXX XXX"
          hint="Shown only to signed-in people."
        />
        <Text className="text-[13px] text-muted-foreground">Photos can't be added from the app yet.</Text>
      </View>

      <View className="gap-stack">
        {errors.form ? <Text className="text-[15px] text-destructive">{errors.form}</Text> : null}
        {canSubmitForReview ? (
          <>
            <Button disabled={busy} className={busy ? "opacity-60" : ""} onPress={() => void save(true)}>
              {busy ? "Saving…" : "Submit for review"}
            </Button>
            <Button variant="tinted" disabled={busy} onPress={() => void save(false)}>
              Save as draft
            </Button>
            <Text className="text-[13px] text-muted-foreground">A RentLink reviewer checks every listing before tenants can see it.</Text>
          </>
        ) : (
          <Button disabled={busy} className={busy ? "opacity-60" : ""} onPress={() => void save(false)}>
            {busy ? "Saving…" : "Save changes"}
          </Button>
        )}
        {id ? (
          <Button variant="ghost" disabled={busy} onPress={() => void remove()}>
            {confirmRemove ? "Tap again to remove this listing for good" : "Remove listing"}
          </Button>
        ) : null}
      </View>
    </FormScreen>
  );
}
