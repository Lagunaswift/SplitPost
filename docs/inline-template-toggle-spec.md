# Carousel: Inline Template Toggle Next to Re-render Button

## Scope

Add a Modern/Bold template toggle inline with the re-render button on the carousel result card. The toggle reads from and writes to `project.carouselBranding.templateId`. The existing project-level selector in `BrandingPanel.tsx` stays as the default-setting interface; this new inline toggle is the per-result override.

No schema changes. No new fields. Same field, two access points — same pattern already used for editable CTA fields.

---

## File: `app/(dashboard)/dashboard/projects/[id]/page.tsx`

### Location

Find the `ResultCard` component. Locate the re-render button block:

```tsx
{canRenderCarousel && (
  <div className="mt-3">
    <button
      onClick={handleRenderCarousel}
      disabled={renderingCarousel}
      className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[var(--rose)] text-white ..."
    >
      {renderingCarousel ? "Rendering..." : carouselImages ? "Re-render Images" : "Generate Carousel Images"}
    </button>
  </div>
)}
```

### Change

Wrap the button in a flex row and add the template toggle to its left:

```tsx
{canRenderCarousel && (
  <div className="mt-3 flex items-center gap-3">
    <div className="flex items-center gap-2">
      <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)]">
        Template
      </span>
      <SingleSelectRow
        options={["Modern", "Bold"]}
        selected={project.carouselBranding?.templateId === "bold" ? "Bold" : "Modern"}
        onChange={(v) => handleTemplateChange(v.toLowerCase() as "modern" | "bold")}
      />
    </div>
    <button
      onClick={handleRenderCarousel}
      disabled={renderingCarousel}
      className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[var(--rose)] text-white hover:translate-y-[-1px] disabled:opacity-50 transition-transform"
    >
      {renderingCarousel ? "Rendering..." : carouselImages ? "Re-render Images" : "Generate Carousel Images"}
    </button>
  </div>
)}
```

### Handler

Add `handleTemplateChange` inside `ResultCard`:

```tsx
const handleTemplateChange = async (templateId: "modern" | "bold") => {
  if (!project.carouselBranding) return;
  const updated = { ...project.carouselBranding, templateId };

  // Persist to Firestore via the existing project update path
  try {
    const token = await getIdToken();
    await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ carouselBranding: updated }),
    });
    // Update local project state so UI reflects the change immediately
    onProjectUpdate?.({ ...project, carouselBranding: updated });
  } catch (err) {
    console.error("Failed to update template", err);
  }
};
```

If `ResultCard` doesn't currently receive an `onProjectUpdate` callback, add it as a prop and pass it down from the parent project page where `setProject` lives. This is needed so toggling the template updates the project state without a full page reload.

### Behaviour

- Toggle is visible only when `canRenderCarousel` is true (same condition as the re-render button).
- Toggling the template persists immediately to Firestore but does NOT auto-trigger a re-render. The user has to click the re-render button to see the new template applied.
- The toggle reflects the current persisted value, so refreshing the page shows the same selection.
- The mini previews in the editable slides section update on toggle if they read from `project.carouselBranding.templateId` — if they're memoized, ensure the dependency includes `templateId`.

### Mini Preview Update

If `CarouselMiniPreview` exists in this file, pass `templateId` as a prop:

```tsx
<CarouselMiniPreview
  type="content"
  branding={project.carouselBranding}
  slideBody={slide.body}
  slideIndex={i}
  templateId={project.carouselBranding.templateId}
/>
```

The component should branch its rendering on `templateId` to show either the Modern or Bold preview style. If implementing the Bold preview is non-trivial, defer it — the main render handles the actual output, the mini preview is decorative.

---

## File: `components/carousel/BrandingPanel.tsx`

No changes. The project-level template selector added in the previous spec stays exactly as it is. Both selectors read and write the same `branding.templateId` field.

---

## Why This Pattern

The voice profile and branding panel are project-level configuration — set once during onboarding, rarely touched. Template choice is closer to generation-level intent — a user might want Modern for an educational carousel and Bold for a launch announcement on the same project, same day.

Burying the toggle inside Edit Voice means two extra clicks per swap and most users forget the setting exists. Inline placement encourages experimentation, surfaces the Bold template to users who would otherwise never try it, and matches the existing convention where project defaults live in branding and per-generation overrides live on the result card.

---

## Files Touched

1. `app/(dashboard)/dashboard/projects/[id]/page.tsx` — add inline template toggle, `handleTemplateChange` handler, optional `onProjectUpdate` prop on `ResultCard`, optional `templateId` prop on `CarouselMiniPreview`.

## Files NOT Touched

- `lib/types.ts` — `templateId` already exists on `CarouselBranding`
- `lib/carousel-renderer.ts` — already routes on `templateId`
- `components/carousel/BrandingPanel.tsx` — project-level selector stays as default-setter
- `components/carousel/SlideModern.tsx` and `SlideBold.tsx` — no template-side changes

## Testing Checklist

1. Open a project carousel result. Confirm the toggle appears to the left of the re-render button.
2. Toggle to Bold. Confirm the selection persists after a page refresh.
3. Click re-render. Confirm the carousel renders with Bold template.
4. Toggle back to Modern. Re-render. Confirm Modern renders.
5. Open `BrandingPanel.tsx` for the same project. Confirm the selector there reflects the current value (they share the same field).
6. Toggle in `BrandingPanel.tsx`. Confirm the inline toggle on the result card reflects the change.
7. Confirm toggling does NOT auto-trigger a re-render — only the button does.
8. Confirm the toggle is hidden when there's no carousel result (when `canRenderCarousel` is false).

## Estimated Effort

20-30 minutes. Single file change, one new handler, one new prop pass-through if `onProjectUpdate` doesn't exist yet. The mini preview update is optional and can be deferred.
