import { afterEach, expect, test, vi } from "vitest";
import { apiFetch } from "./transport";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const guestPath = "/api/v1/public/invitations/by-address/quiet-garden";
const id = "62654033-a24e-48c1-aec0-26122499f18a";

test("Romantic accepts the RSVP snapshot without a cover", async () => {
  vi.stubEnv("POVOD_INTERNAL_API_ORIGIN", "http://127.0.0.1:4000");
  const content = {
    locale: "ru",
    firstName: "Anna",
    secondName: "Ivan",
    date: "2027-08-15",
    greeting: "",
    message: "",
    ceremony: "16:00",
    venue: "",
    dressCode: "",
    transfer: "",
    gifts: "",
    signoff: "",
    schedule: [],
  };
  const snapshot = {
    templateVersionId: "romantic-v1",
    snapshotId: id,
    cover: null,
    content,
    rsvp: {
      formVersionId: id,
      schema: "garden-v1",
      nameMaxLength: 80,
      maxCompanions: 2,
    },
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(snapshot))
      .mockResolvedValueOnce(
        Response.json({ ...snapshot, cover: { width: 640, height: 480 } }),
      )
      .mockResolvedValueOnce(
        Response.json({ ...snapshot, content: { ...content, ceremony: 16 } }),
      ),
  );
  const path = "/api/v1/public/invitations/by-address/romantic";
  await expect(apiFetch(path)).resolves.toMatchObject(snapshot);
  await expect(apiFetch(path)).rejects.toMatchObject({ status: 503 });
  await expect(apiFetch(path)).rejects.toMatchObject({ status: 503 });
});

test("Together cover accepts only the snapshot token", async () => {
  vi.stubEnv("POVOD_INTERNAL_API_ORIGIN", "http://127.0.0.1:4000");
  const snapshot = {
    templateVersionId: "wedding-together-v1",
    snapshotId: id,
    cover: { width: 640, height: 480 },
    rsvp: {
      formVersionId: id,
      schema: "garden-v1",
      nameMaxLength: 80,
      maxCompanions: 2,
    },
  };
  const content = {
    locale: "ru",
    names: { first: "Dana", second: "Alex" },
    event: {
      date: "2027-09-01",
      startTime: "18:00",
      timeZone: "Europe/Samara",
    },
    venue: { name: "Hall", address: "10 Main Street" },
    photo: { alt: "Together", mediaId: id },
    note: { enabled: false, heading: "", body: "" },
    copy: {
      heroLabel: "",
      separator: "",
      intro: "",
      eventHeading: "",
      dateLabel: "",
      venueLabel: "",
      photoHeading: "",
      rsvpHeading: "",
      rsvpIntro: "",
      rsvpAction: "Respond",
      signoff: "",
    },
  };
  const fetchFake = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ ...snapshot, content }))
    .mockResolvedValueOnce(
      Response.json({
        ...snapshot,
        content: {
          ...content,
          photo: {
            ...content.photo,
            mediaId: "62654033-a24e-48c1-aec0-26122499f18b",
          },
        },
      }),
    )
    .mockResolvedValueOnce(
      Response.json({ ...snapshot, content: { photo: content.photo } }),
    );
  vi.stubGlobal("fetch", fetchFake);
  await expect(apiFetch(guestPath)).resolves.toMatchObject({ snapshotId: id });
  await expect(apiFetch(guestPath)).rejects.toMatchObject({ status: 503 });
  await expect(apiFetch(guestPath)).rejects.toMatchObject({ status: 503 });
});

test("guest reads use the configured upstream, strip credentials and reject redirects", async () => {
  vi.stubEnv("POVOD_INTERNAL_API_ORIGIN", "http://127.0.0.1:4000");
  const fetchFake = vi.fn().mockResolvedValue(
    Response.json({
      templateVersionId: "wedding-garden-v1",
      snapshotId: id,
      content: { heroMediaId: null },
      cover: null,
      rsvp: {
        formVersionId: id,
        schema: "garden-v1",
        nameMaxLength: 80,
        maxCompanions: 2,
      },
    }),
  );
  vi.stubGlobal("fetch", fetchFake);
  await apiFetch(guestPath, {
    headers: {
      Cookie: "synthetic-cookie",
      Authorization: "synthetic-auth",
      "X-CSRF-Token": "synthetic-csrf",
    },
  });
  const [url, options] = fetchFake.mock.calls[0];
  expect(url).toBe("http://127.0.0.1:4000" + guestPath);
  expect(options).toMatchObject({
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
  });
  expect([...options.headers.keys()]).toEqual([]);
  await expect(apiFetch(guestPath + "/cover/" + id + "?raw=1")).rejects.toThrow(
    "Untrusted API path",
  );
  await expect(apiFetch(guestPath, { method: "POST" })).rejects.toThrow(
    "read-only",
  );
  expect(fetchFake).toHaveBeenCalledTimes(1);
});

test("the browser posts through its own guest address without cookies or a CSRF bootstrap", async () => {
  vi.stubGlobal("window", {});
  const fetchFake = vi.fn().mockResolvedValue(
    Response.json(
      {
        responseId: id,
        receivedAt: "2026-11-23T00:00:00.000Z",
      },
      { status: 201 },
    ),
  );
  vi.stubGlobal("fetch", fetchFake);
  await apiFetch(guestPath + "/rsvp", {
    method: "POST",
    headers: {
      Cookie: "synthetic",
      Authorization: "synthetic",
      "Idempotency-Key": id,
    },
    body: "{}",
  });
  expect(fetchFake).toHaveBeenCalledTimes(1);
  const [url, options] = fetchFake.mock.calls[0];
  expect(url).toBe("/rsvp");
  expect(options).toMatchObject({
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
  });
  expect(options.headers.get("Cookie")).toBeNull();
  expect(options.headers.get("X-CSRF-Token")).toBeNull();
  expect(options.headers.get("Idempotency-Key")).toBe(id);
});

test("Warm Portrait accepts a guest snapshot with RSVP switched off and rejects a conflicting form", async () => {
  vi.stubEnv("POVOD_INTERNAL_API_ORIGIN", "http://127.0.0.1:4000");
  const snapshot = {
    templateVersionId: "warm-portrait-v1",
    snapshotId: id,
    cover: null,
    rsvp: null,
    content: {
      locale: "ru",
      firstName: "Anna",
      secondName: "Ivan",
      date: "2027-08-15",
      greeting: "",
      message: "",
      dressCode: "",
      dressMenNote: "",
      dressNote: "",
      gifts: "",
      giftsNote: "",
      rsvpNote: "",
      venueName: "",
      venueAddress: "",
      venueNote: "",
      paletteWomen: [],
      paletteMen: [],
      photo: { mediaId: null, alt: "" },
      schedule: [],
      contacts: [],
      blocks: {
        welcome: true,
        calendar: true,
        dress: true,
        gifts: true,
        schedule: true,
        venue: true,
        rsvp: false,
        contacts: true,
      },
    },
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(snapshot))
      .mockResolvedValueOnce(
        Response.json({
          ...snapshot,
          rsvp: {
            formVersionId: id,
            schema: "garden-v1",
            nameMaxLength: 80,
            maxCompanions: 2,
          },
        }),
      ),
  );
  const path = "/api/v1/public/invitations/by-address/warm-portrait";
  await expect(apiFetch(path)).resolves.toMatchObject(snapshot);
  await expect(apiFetch(path)).rejects.toMatchObject({ status: 503 });
});
