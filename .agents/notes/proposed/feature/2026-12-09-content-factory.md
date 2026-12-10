# Agent Note: SkinBuddy Content Factory

Status: proposed

English | [中文](2026-12-09-content-factory.zh.md)

## Problem

SkinBuddy needs an autonomous beauty-industry spoken-content production workflow for factory OEM/ODM lead generation and store visit conversion. Depending on Qiboshi, Kaipai, Logan, metered cloud media APIs, or unlicensed client assets prevents a controlled local service offering. DSH already found MuseTalk lip quality unsuitable, so the product must not assume that a working inference command equals deliverable media.

The first factory service target is 30 reviewed 30–60 second videos per month. The system must connect customer authorization, scripts, visual production, review, delivery, publication, metric snapshots, conversion attribution, and controlled iteration instead of producing isolated MP4 files.

## Proposal

- Add a native `Content Factory` module to the existing SkinBuddy Studio Electron application, with dashboard, customer rights, batch scripts, production queue, review and delivery, analytics, and engine diagnostics surfaces. Reuse the existing lifecycle, DataApi, IpcApi, SQLite, JobManager, path registry, logging, UI, and packaging systems.
- Support B2B factory and B2C store workflows with four versioned templates: factory analysis, sampling and delivery proof, store education, and store experience. Copy no protected competitor interface, media, font, music, or template asset.
- Define a `VisualDriver` contract with `capabilities`, `probe`, `render`, and `cancel`. Support `lip_sync`, `audio_driven`, and `voiceover_montage` source modes through isolated profiles; the business application stores only `sourceMode`, `driverProfileId`, revision, and parameter hash.
- Exclude MuseTalk from all production candidates and further tuning. Validate LatentSync 1.5/256 first on authorized Chinese media, then EchoMimic v2/v1 as a distinct audio-driven generation route. Do not assume LatentSync 1.6/512 fits the 16GB GPU because its official inference requirement is 18GB.
- Require the IP subject and two internal reviewers to accept normal-speed blind reviews before enabling a digital-human profile for production. Treat mouth sync, dental/oral artifacts, or identity failure as hard rejection; use SyncNet and other objective metrics only as supporting evidence.
- Provide `voiceover_montage` as a first-class delivery mode using authorized prerecorded human shots without matching-speech close-ups, licensed voiceover, factory/store B-roll, subtitles, and template packaging. Label it as intelligent montage rather than lip-synced digital-human output.
- Store permanent ContentIDs, client-scoped assets and consent, batch items, immutable source and resolved Timeline JSON, stage runs, review revisions, publications, metric snapshots, leads, conversion events, and single-variable experiments in SQLite and managed local files.
- Run GPU visual work through one `content.gpu` JobManager queue. Hash stage inputs, validate partial artifacts before atomic promotion, retain manifests, and resume the same ContentID after Python or Electron termination without delivering partial media.
- Import publication metrics through official OAuth APIs when authorized, with authorized Lark sheets, CSV/Excel, human-confirmed screenshot OCR, and manual registration as fallbacks. Keep snapshots append-only and deduplicated; separate direct, manual, and unattributed conversions. Do not scrape platforms or depend on Douyin CLI.
- Deliver one authorized 45-second vertical slice before expanding to the four-template MVP, then run a real 30-item batch on the target RTX 5060 Ti machine. Keep digital-human and montage throughput evidence separate, and do not enter the paid pilot or publish a formal installer before acceptance.

## Alternatives considered

- A separate Windows client would duplicate SkinBuddy identity, persistence, IPC security, job recovery, logging, packaging, and business integration.
- A third-party client shell or metered cloud fallback would not create an autonomous local production capability and would hide quality or cost failures.
- Continuing MuseTalk tuning would repeat DSH's rejected path and delay evidence from materially different visual drivers.
- A general timeline editor, template marketplace, automatic publishing, or automatic engagement would expand scope without proving the required content-service loop.

## Acceptance criteria

- AC1 — An operator can complete customer setup, batch scripting, production, review, delivery, publication registration, and analytics from native Content Factory pages without a standalone HTML tool data island (verification: product owner, renderer and Electron)
- AC2 — Expired, revoked, insufficient, or cross-client consent blocks job creation and export, and one client cannot read or reference another client's assets, avatars, or leads (verification: rights owner, main integration)
- AC3 — MuseTalk has no production adapter; only certified driver profiles are available to batches, and LatentSync 1.6/512 is not advertised as supported on the 16GB target without contrary measured evidence (verification: engine owner, engine probe and code inspection)
- AC4 — The IP subject and two internal reviewers accept all three authorized 30/45/60-second digital-human probes before that profile is production-enabled; any hard visual or sync defect rejects it regardless of RMS or SyncNet values (verification: media QA, blind review record)
- AC5 — The voiceover-montage mode produces a reviewed 1080x1920 H.264/AAC 45-second deliverable with authorized media, synchronized subtitles, cover, and honest non-digital-human labeling (verification: media QA, Electron and media inspection)
- AC6 — Terminating Python or Electron during each production stage resumes the same ContentID from valid hashed artifacts, never reuses `.partial` output, never duplicates verified stages, and never exports incomplete media (verification: engine owner, fault-injection integration)
- AC7 — A monthly batch supports 30 distinct scripts and all four templates, requires script approval and internal/customer review, and preserves prior media and review records when a revision is requested (verification: product owner, main and renderer)
- AC8 — Metric imports preserve append-only deduplicated snapshots, OCR requires source-image confirmation, B2B/B2C funnels retain their distinct conversion events, and unknown attribution remains unattributed (verification: data owner, main integration and renderer)
- AC9 — Experiments reject differences outside their declared single variable and report insufficient samples as directional observations rather than significant or guaranteed ROI improvements (verification: data owner, shared and main tests)
- AC10 — A real 30-item target-machine batch meets the approved media QC gates with zero black/corrupt/silent or incorrect-subtitle deliverables; any digital-human performance claim is based on measured evidence and no formal setup or `latest.yml` is published before acceptance (verification: release owner, packaged artifact and media batch)

## Risks

- Local visual drivers may fail human review or exceed the GPU/time budget; the montage mode preserves delivery value but must never be misrepresented as digital-human generation.
- Official metric fields and permissions may be unavailable; connectors must expose their authorization state and use truthful fallbacks rather than simulated success.
- Long-running local inference introduces orphan processes, damaged artifacts, and recovery complexity; single-GPU locking, heartbeats, hashes, and fault injection are mandatory.
- Customer media, voice, portrait, contact, and authorization data are sensitive; managed-path containment, cross-client checks, controlled media preview, and redacted logs are required.
- The current main worktree contains unrelated changes; implementation must remain isolated and must not modify existing locks, formula safeguards, tool originals, or `D:\SkinBuddy\VideoFactory`.
