"use client";

import { useState } from "react";
import { DISTRICTS } from "@/lib/constants";
import { defaultMenu } from "@/lib/menu";
import type { Settings } from "@/lib/settings";
import { api, useAction } from "./client";
import { GarmentImages } from "./garment-images";
import { ImageField } from "./image-upload";
import { MenuEditor } from "./menu-editor";
import { field, Panel, primaryButton } from "./ui";

type TextKey = {
  [K in keyof Settings]: Settings[K] extends string ? K : never;
}[keyof Settings];
type NumberKey = "deliveryFee" | "localDeliveryFee" | "freeDeliveryThreshold";

export function SettingsForm({ initial, categories }: { initial: Settings; categories: { name: string; slug: string }[] }) {
  const { busy, run } = useAction();
  const [values, setValues] = useState(initial);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setValues((v) => ({ ...v, [key]: value }));

  const text = (key: TextKey, label: string, placeholder = "", rows?: number) => (
    <label className="block text-sm font-semibold">
      {label}
      {rows ? (
        <textarea rows={rows} value={values[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value as never)} className={field} />
      ) : (
        <input value={values[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value as never)} className={field} />
      )}
    </label>
  );

  const money = (key: NumberKey, label: string) => (
    <label className="block text-sm font-semibold">
      {label}
      <input type="number" min={0} step={1} value={values[key]} onChange={(e) => set(key, Number(e.target.value))} className={field} />
    </label>
  );

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        // An untouched standard menu is saved as empty, so new categories keep appearing in it.
        const standard = JSON.stringify(values.menu) === JSON.stringify(defaultMenu(categories, initial.leagues));
        // Bulk pricing and the logos have their own pages; leaving them out keeps this form from overwriting newer ones.
        const rest = { ...values, bulkPricing: undefined, fabrics: undefined, leagues: undefined, companies: undefined };
        run(() => api("/api/admin/settings", "PATCH", standard ? { ...rest, menu: [] } : rest), "Settings saved");
      }}
    >
      <Panel title="WhatsApp and contact">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("whatsappNumber", "WhatsApp number", "077 123 4567")}
          {text("phone", "Phone number")}
          {text("email", "Email")}
          {text("address", "Office address")}
          {text("factoryAddress", "Factory address")}
          {text("instagramUrl", "Instagram link", "https://instagram.com/yourshop")}
          {text("facebookUrl", "Facebook link", "https://facebook.com/yourshop")}
          {text("tiktokUrl", "TikTok link", "https://tiktok.com/@yourshop")}
        </div>
        <h3 className="mt-6 text-sm font-bold">Map location on the Contact Us page</h3>
        <p className="mt-1 mb-3 text-sm text-black/60">
          In Google Maps, right-click your building and click the two numbers at the top to copy them, then paste them into the latitude box. Leave both empty to search for the office address instead.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Latitude
            <input
              value={values.mapLatitude}
              placeholder="7.123456"
              onChange={(e) => {
                // Google Maps copies both numbers together, so split them into the two boxes.
                const [latitude, longitude] = e.target.value.split(",");
                setValues((v) => ({ ...v, mapLatitude: latitude, mapLongitude: longitude?.trim() || v.mapLongitude }));
              }}
              className={field}
            />
          </label>
          {text("mapLongitude", "Longitude", "80.123456")}
        </div>
      </Panel>

      <Panel title="Shop front">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("shopName", "Shop name")}
          {text("announcement", "Top announcement line")}
          {text("currency", "Currency label (prices are not converted)", "LKR")}
          {text("heroTitle", "Large homepage heading")}
          <ImageField label="Logo" hint="Required size: 512 × 512 px (square), PNG with a transparent background." value={values.logoUrl} onChange={(url) => set("logoUrl", url)} />
        </div>
      </Panel>

      <Panel title="About Us page">
        <div className="space-y-4">
          <label className="block text-sm font-semibold">
            Years of experience (0 = hide)
            <input type="number" min={0} max={100} step={1} value={values.aboutYears} onChange={(e) => set("aboutYears", Number(e.target.value))} className={field} />
          </label>
          <p className="text-sm text-black/60">Number cards count up on the page and show a + sign. A card is hidden if its number is 0 or its label is empty.</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {values.aboutStats.map((stat, index) => {
              const change = (patch: Partial<typeof stat>) =>
                set("aboutStats", values.aboutStats.map((old, i) => (i === index ? { ...old, ...patch } : old)));
              return (
                <div key={index} className="space-y-2">
                  <label className="block text-sm font-semibold">
                    Card {index + 1} number
                    <input type="number" min={0} max={10000000} step={1} value={stat.number} onChange={(e) => change({ number: Number(e.target.value) })} className={field} />
                  </label>
                  <label className="block text-sm font-semibold">
                    Card {index + 1} label
                    <input value={stat.label} maxLength={60} placeholder="Orders delivered" onChange={(e) => change({ label: e.target.value })} className={field} />
                  </label>
                </div>
              );
            })}
          </div>
          {text("aboutText", "Introduction (who we are)", "", 4)}
          {text("aboutWork", "What we do", "", 4)}
          <p className="text-sm text-black/60">The four points below appear as cards. Leave a title empty to hide that card. Upload an icon to replace the standard one, or remove yours to bring it back.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {values.aboutValues.map((value, index) => {
              const change = (patch: Partial<typeof value>) =>
                set("aboutValues", values.aboutValues.map((old, i) => (i === index ? { ...old, ...patch } : old)));
              return (
                <div key={index} className="space-y-2">
                  <label className="block text-sm font-semibold">
                    Point {index + 1} title
                    <input value={value.title} maxLength={60} onChange={(e) => change({ title: e.target.value })} className={field} />
                  </label>
                  <label className="block text-sm font-semibold">
                    Point {index + 1} text
                    <textarea rows={3} value={value.text} maxLength={300} onChange={(e) => change({ text: e.target.value })} className={field} />
                  </label>
                  <ImageField label={`Point ${index + 1} icon`} hint="Square PNG with a transparent background, for example 512 × 512 px." value={value.icon} onChange={(icon) => change({ icon })} />
                </div>
              );
            })}
          </div>
        </div>
      </Panel>

      <GarmentImages
        images={values.garmentImages}
        onChange={(index, url) => setValues((v) => ({ ...v, garmentImages: v.garmentImages.map((old, i) => (i === index ? url : old)) }))}
      />

      <MenuEditor menu={values.menu} categories={categories} leagues={initial.leagues} onChange={(menu) => set("menu", menu)} onReset={() => set("menu", defaultMenu(categories, initial.leagues))} />

      <Panel title="Delivery and payment">
        <div className="grid gap-4 sm:grid-cols-2">
          {money("deliveryFee", "Standard delivery fee (LKR)")}
          {money("freeDeliveryThreshold", "Free delivery from (LKR, 0 = never)")}
          <label className="block text-sm font-semibold">
            Your local district
            <select value={values.localDistrict} onChange={(e) => set("localDistrict", e.target.value as Settings["localDistrict"])} className={field}>
              <option value="">None</option>
              {DISTRICTS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          {money("localDeliveryFee", "Local delivery fee (LKR)")}
          <div className="sm:col-span-2">
            {text("bankDetails", "Bank account details shown for bank transfers", "Bank, branch, account name, account number", 4)}
          </div>
        </div>
      </Panel>

      <button type="submit" disabled={busy} className={primaryButton}>Save settings</button>
    </form>
  );
}
