// 서울 열린데이터광장 문화행사 API → events 테이블 수집 (upsert)
// - API 키(SEOUL_API_KEY)는 Edge Function secret 으로만 관리한다. 브라우저에는 노출되지 않는다.
// - 로그인한 사용자만 호출할 수 있다 (verify_jwt 기본값 true).
// - 마지막 수집 후 6시간 이내면 외부 API를 다시 호출하지 않는다 (호출량 보호). { force: true } 로 무시 가능.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PAGE = 1000;
const THROTTLE_MS = 6 * 60 * 60 * 1000;

type SeoulRow = Record<string, string>;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function toDate(v: string | undefined): string | null {
  const s = (v ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function toNum(v: string | undefined): number | null {
  const n = Number(v);
  return v && Number.isFinite(n) && n !== 0 ? n : null;
}

function toEvent(r: SeoulRow, cutoff: string) {
  const external_id = /cultcode=(\d+)/.exec(r.HMPG_ADDR ?? "")?.[1];
  const start_date = toDate(r.STRTDATE);
  const end_date = toDate(r.END_DATE);
  if (!external_id || !start_date || !end_date || !r.TITLE) return null;
  if (end_date < cutoff) return null; // 종료 후 60일이 지난 행사는 수집하지 않는다
  return {
    external_id,
    category: r.CODENAME ?? "",
    district: r.GUNAME ?? "",
    title: r.TITLE.trim(),
    start_date,
    end_date,
    place: (r.PLACE ?? "").trim(),
    org_name: r.ORG_NAME ?? "",
    target: (r.USE_TRGT ?? "").trim(),
    fee_text: r.USE_FEE ?? "",
    is_free: r.IS_FREE === "무료",
    image_url: r.MAIN_IMG || null,
    link_url: r.ORG_LINK || r.HMPG_ADDR || null,
    lat: toNum(r.LAT),
    lng: toNum(r.LOT),
    run_time: r.PRO_TIME ?? "",
    performer: r.PLAYER ?? "",
    program: r.PROGRAM ?? "",
    description: r.ETC_DESC ?? "",
    synced_at: new Date().toISOString(),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST 요청만 지원합니다." }, 405);

  const apiKey = Deno.env.get("SEOUL_API_KEY");
  if (!apiKey) return json({ error: "서버에 SEOUL_API_KEY가 설정되지 않았습니다." }, 500);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let force = false;
  try {
    force = (await req.json())?.force === true;
  } catch { /* body 없음 */ }

  // 6시간 이내 수집 기록이 있으면 건너뜀
  if (!force) {
    const { data: last } = await admin
      .from("events")
      .select("synced_at")
      .order("synced_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (last && Date.now() - new Date(last.synced_at).getTime() < THROTTLE_MS) {
      const { count } = await admin.from("events").select("id", { count: "exact", head: true });
      return json({ skipped: true, reason: "최근 6시간 이내에 이미 수집했습니다.", total: count ?? 0, lastSyncedAt: last.synced_at });
    }
  }

  const cutoff = new Date(Date.now() + 9 * 3600 * 1000 - 60 * 86400 * 1000).toISOString().slice(0, 10); // KST 기준 60일 전
  const collected = new Map<string, ReturnType<typeof toEvent>>();
  let fetched = 0;
  let total = Infinity;

  try {
    for (let start = 1; start <= total; start += PAGE) {
      const url = `http://openapi.seoul.go.kr:8088/${apiKey}/json/culturalEventInfo/${start}/${start + PAGE - 1}/`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`서울 API HTTP ${res.status}`);
      const body = await res.json();
      const info = body.culturalEventInfo;
      if (!info) throw new Error(`서울 API 오류: ${body.RESULT?.MESSAGE ?? "알 수 없는 응답"}`);
      if (info.RESULT?.CODE !== "INFO-000") throw new Error(`서울 API 오류: ${info.RESULT?.MESSAGE}`);
      total = info.list_total_count;
      for (const row of info.row as SeoulRow[]) {
        fetched++;
        const ev = toEvent(row, cutoff);
        if (ev) collected.set(ev.external_id, ev);
      }
    }
  } catch (e) {
    return json({ error: `외부 API 호출 실패: ${(e as Error).message}` }, 502);
  }

  const rows = [...collected.values()];
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await admin.from("events").upsert(rows.slice(i, i + 500), { onConflict: "external_id" });
    if (error) return json({ error: `DB 저장 실패: ${error.message}` }, 500);
  }

  return json({ skipped: false, fetched, saved: rows.length, total });
});
