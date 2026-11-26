
/* 물범샵 Supabase 연결 파일 */

"use strict";

var db;

const SUPABASE_URL =
  "https://ovplucswkdcxbkrraqaa.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_t7iSh6nRNP3N_5qP2Wonsg_NpPFn6M_";

// Supabase 연결 확인
if (!window.supabase || !window.supabase.createClient) {
  console.error("Supabase 라이브러리를 불러오지 못했습니다.");
} else {
  db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  window.db = db;

  console.log("Supabase 클라이언트 준비 완료");

  // 상품 개수 확인
  db.from("shop_products")
    .select("id", { count: "exact", head: true })
    .then(({ count, error }) => {
      if (error) {
        console.error("Supabase 연결 오류:", error.message);
      } else {
        console.log(`연결 성공: 상품 ${count}개`);
      }
    })
    .catch((error) => {
      console.error("Supabase 연결 오류:", error);
    });
}
