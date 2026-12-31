// One source for sign-up and the signed-in help screen. Values supplied by the
// operator are rendered as text only. Never put member data in these meta tags.
export function memberPolicy(parent,en){
 const t=(ko,english)=>en?english:ko;
 const meta=name=>document.querySelector('meta[name="runway-'+name+'"]')?.content.trim()||'';
 const operator=meta('operator'),contact=meta('support'),privacy=meta('privacy');
 const add=(to,tag,copy)=>{
  const el=document.createElement(tag);el.textContent=copy;to.append(el);return el;
 };
 const entry=(name,...terms)=>{
  const panel=add(parent,'details','');
  add(panel,'summary',name);
  for(const term of terms)add(panel,'p',term);
 };
 parent.replaceChildren();
 add(parent,'p',t('런웨이팝 회원판 · 안내 v1','Runway Pop members · Notice v1'));
 add(parent,'p',t('운영자 · ','Operator · ')+(operator||t('개인 시험판 관리자','Private preview administrator')));
 if(/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(contact)){
  const a=add(parent,'a',t('비공개 문의 · ','Private contact · ')+contact);
  a.href='mailto:'+contact;
 }else add(parent,'p',t('로그인 후 계정 관리 → 비공개 문의를 이용하세요. 로그인할 수 없으면 시험판 초대자에게 비공개로 문의하세요.','After signing in, use Account → Private support. If locked out, contact the preview organizer privately.'));
 entry(t('이용약관','Terms of use'),
  t('무료 퍼즐과 꾸미기를 제공합니다. 체험 기록은 회원 계정으로 이전되지 않습니다. 포인트·의상은 게임에서만 사용하며 현금화·매매·양도할 수 없습니다. 유료 결제나 광고는 없습니다.','The puzzle and dress-up game is free. Demo progress does not transfer to an account. Points and outfits are for use in the game only. No cash-out, sale, transfers, paid purchases or ads.'),
  t('내 계정만 이용하고 비밀번호와 복구 코드를 공유하지 마세요. 사칭·괴롭힘·부적절한 닉네임·부정한 보상 획득·서비스 방해는 금지합니다.','Use only your account. Never share passwords or recovery codes. Impersonation, harassment, abusive nicknames, cheating and service disruption are prohibited.'),
  t('운영자는 위반 기록을 확인해 공개 제한·이용 정지 등을 할 수 있습니다. 신고 번호와 함께 비공개로 이의를 신청할 수 있습니다. 점검·서비스 변경과 중요한 약관 변경은 적용 전 공지합니다.','After reviewing reports, the operator may restrict visibility or suspend access. Appeal privately with your case number. Maintenance, service changes and material changes to the terms will be announced in advance.'));
 entry(t('개인정보 처리방침','Privacy notice'),
  t('가입·인증·게임 제공과 기록 복구를 위해 아이디, 비밀번호 검증값, 세션, 선택한 복구 코드의 검증값, 캐릭터·보유 의상·염색·저장 코디·화보·완주·거래·보상 및 선택한 백업을 처리합니다. 비밀번호와 복구 코드 원문은 계정 DB에 저장하지 않습니다.','For account access, gameplay and recovery, we process your ID, password verifier, sessions, optional recovery code verifier, characters, wardrobe, dyes, saved looks, covers, results, transactions, rewards and optional save backups. The account database stores no plaintext passwords or recovery codes.'),
  t('로그인 보안과 부정 이용 방지를 위해 로그인 시각·기기 종류·브라우저를 90일간 보관합니다. 세션은 최대 7일입니다. 진행 중인 판과 설정은 기기에도 남습니다. 공유 기기에서는 로그아웃 후 필요한 기록을 백업하고 사이트 데이터를 지우세요.','For sign-in security and abuse prevention, we retain sign-in time, device type and browser for 90 days. Sessions last at most 7 days. Unfinished boards and settings can remain on your device. On shared devices, sign out, back up needed progress and clear site data.'),
  t('광장 참여 시 닉네임과 선택한 코디·점수·출품작이 다른 회원에게 보입니다. 친구·투표·차단·신고 내역은 관계 관리와 신고 처리에 사용합니다. 공유한 이미지·코드는 받는 사람이 보관할 수 있습니다.','Joining the Plaza can make your nickname and the looks, scores or entries you submit visible to other members. We use friend, vote, block and report records for social features and moderation. Recipients can keep shared images and codes.'),
  t('계정 기록은 원칙적으로 탈퇴 확정 시 삭제합니다. 문의 내용과 답변, 신고 당시 닉네임은 처리 후 90일 또는 관련 계정 삭제 시점 중 이른 때까지 보관합니다. 백업은 순환 교체까지 남을 수 있습니다.','Account records are normally deleted at final account deletion. Support messages, replies and reported nickname snapshots are removed 90 days after resolution or on account deletion, whichever comes first. Backups can remain until rotation.'),
  privacy||t('개인 클라우드 시험 환경에서 운영합니다. 외부 공개 전 처리 근거, 호스팅·위탁, 국외 이전, 백업 파기 일정과 담당 연락처를 확정해야 합니다.','This private cloud preview requires confirmation of processing grounds, hosting, service providers, international transfers, backup erasure and privacy contacts before public access.'),
  t('내 계정의 정보 열람·정정·삭제·처리정지, 동의 철회 또는 피해 구제는 비공개 문의의 개인정보 항목에서 요청하세요. 본인 확인이 어려우면 요청 처리가 제한될 수 있습니다.','Use Private support → Privacy to request access, correction, deletion, restriction, consent withdrawal or redress. We may be unable to act without confirming ownership.'));
 entry(t('연령과 안전','Age and safety'),
  t('보호자 동의가 필요한 경우 가입 전에 운영자에게 문의하세요. 현재는 아동 가입을 위한 동의 확인 절차가 없습니다. 개인정보나 연락처를 닉네임·문의 내용에 넣지 마세요.','Contact the operator before registering if you need guardian consent. The current version cannot verify guardian consent for child accounts. Keep personal details and contact information out of display names and support messages.'));
 entry(t('계정 복구와 탈퇴','Recovery and deletion'),
  t('로그인 후 계정 관리에서 일회용 복구 코드를 미리 발급해 별도로 보관하세요. 코드 사용·재발급·비밀번호 변경 시 기존 코드는 만료됩니다. 비밀번호와 코드가 모두 없으면 직접 복구할 수 없습니다.','After signing in, get and securely store a one-time recovery code from Account. The code expires on use, replacement or password change. Self-service recovery requires the code if you lose your password.'),
  t('탈퇴 예약 시 모든 기기에서 로그아웃하고 공개 코디와 출품을 내리며 순위를 숨깁니다. 7일 안에 로그인하여 취소를 확인해야 계정을 유지할 수 있습니다. 취소해도 이전 출품과 순위 공개는 자동 복구되지 않습니다.','Scheduling deletion ends all sessions, removes public looks and entries and hides ranks. Sign in and explicitly cancel within 7 days to keep the account. Cancellation does not restore entries or republish ranks.'));
}
