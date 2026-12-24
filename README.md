# 낱말풀이

국립국어원 우리말샘 오픈 API를 활용한 국어사전 검색 페이지입니다.

- 페이지: https://longinthegales.github.io/malpuli/
- `worker/`: API 키를 숨기는 중계 서버(Cloudflare Worker). 키는 `npx wrangler secret put OPENDICT_KEY`로만 넣고 저장소에는 올리지 않습니다.
- 사전 내용 출처: 국립국어원 우리말샘, [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/)
