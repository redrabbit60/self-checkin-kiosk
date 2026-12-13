// 키오스크 화면의 문구 (언어별로 같은 키를 가짐. 문구는 이 파일에만 둠)
// 한국어: 매장이 고객에게 하는 말은 '~습니다/~입니다', 버튼은 짧게. 일본어: です・ます。

export const LANGUAGES = ['ko', 'ja', 'en'];

// 언어 선택 화면은 언어를 아직 고르기 전이므로 3개 언어를 그대로 보여 줌
export const LANGUAGE_CHOICES = [
  { code: 'ko', label: '한국어' },
  { code: 'ja', label: '日本語' },
  { code: 'en', label: 'English' }
];
export const LANGUAGE_PROMPT = '언어를 선택해 주세요 / 言語を選んでください / Select your language';

export const MESSAGES = {
  ko: {
    welcome: '셀프 체크인에 오신 것을 환영합니다',
    lookupTitle: '예약을 불러옵니다',
    lookupHint: '예약할 때 입력하신 전화번호를 입력해 주세요.',
    phoneLabel: '전화번호',
    keypadDelete: '지우기',
    keypadClear: '전체 삭제',
    verifyTitle: '본인 확인',
    verifyHint: '여권에 적힌 영문 성을 입력해 주세요.',
    surnameLabel: '영문 성 (예: KIM)',
    next: '다음',
    back: '이전',
    restart: '처음으로',
    checking: '확인하고 있습니다…',
    errorNotFound: '일치하는 예약을 찾을 수 없습니다. 스태프에게 문의해 주세요.',
    errorLocked: (minutes) => `입력 횟수를 초과했습니다. ${minutes}분 뒤에 다시 시도하거나 스태프에게 문의해 주세요.`,
    errorNetwork: '연결에 문제가 있습니다. 잠시 후 다시 시도하거나 스태프에게 문의해 주세요.',
    reviewTitle: '예약 내용을 확인해 주세요',
    reviewSpace: '공간',
    reviewStart: '시작',
    reviewEnd: '종료',
    reviewOptions: '옵션',
    reviewNoOptions: '없음',
    reviewPlan: '플랜',
    reviewTotal: '예약 금액',
    reviewEmail: '이메일',
    reviewPhone: '전화번호',
    reviewPlanNote: '플랜을 변경하시려면 직원에게 말씀해 주세요.',
    reviewConfirm: '내용이 맞습니다',
    handoffTitle: '확인해 주셔서 감사합니다',
    handoffBody: '이후 절차는 스태프가 이어서 안내해 드립니다. 잠시만 기다려 주세요.',
    quantity: (qty) => `${qty}개`,
    dateTime: (month, day, time) => `${month}월 ${day}일 ${time}`
  },
  ja: {
    welcome: 'セルフチェックインへようこそ',
    lookupTitle: 'ご予約を呼び出します',
    lookupHint: 'ご予約のときに入力した電話番号を入力してください。',
    phoneLabel: '電話番号',
    keypadDelete: '1文字消す',
    keypadClear: 'すべて消す',
    verifyTitle: '本人確認',
    verifyHint: 'パスポートに書かれたローマ字の姓を入力してください。',
    surnameLabel: 'ローマ字の姓（例：KIM）',
    next: '次へ',
    back: '戻る',
    restart: '最初へ',
    checking: '確認しています…',
    errorNotFound: 'ご予約が見つかりません。スタッフにお声がけください。',
    errorLocked: (minutes) => `入力回数の上限を超えました。${minutes}分後にもう一度お試しいただくか、スタッフにお声がけください。`,
    errorNetwork: '接続に問題があります。しばらくしてからもう一度お試しいただくか、スタッフにお声がけください。',
    reviewTitle: 'ご予約の内容をご確認ください',
    reviewSpace: 'スペース',
    reviewStart: '開始',
    reviewEnd: '終了',
    reviewOptions: 'オプション',
    reviewNoOptions: 'なし',
    reviewPlan: 'プラン',
    reviewTotal: 'ご予約金額',
    reviewEmail: 'メールアドレス',
    reviewPhone: '電話番号',
    reviewPlanNote: 'プランを変更したい場合は、スタッフにお申し付けください。',
    reviewConfirm: '内容に間違いありません',
    handoffTitle: 'ご確認ありがとうございます',
    handoffBody: 'このあとの手続きは、スタッフがご案内します。少々お待ちください。',
    quantity: (qty) => `${qty}個`,
    dateTime: (month, day, time) => `${month}月${day}日 ${time}`
  },
  en: {
    welcome: 'Welcome to self check-in',
    lookupTitle: 'Find your reservation',
    lookupHint: 'Enter the phone number you used when you booked.',
    phoneLabel: 'Phone number',
    keypadDelete: 'Delete',
    keypadClear: 'Clear',
    verifyTitle: 'Verify your identity',
    verifyHint: 'Enter your surname exactly as it appears on your passport.',
    surnameLabel: 'Surname in English (e.g. KIM)',
    next: 'Next',
    back: 'Back',
    restart: 'Start over',
    checking: 'Checking…',
    errorNotFound: 'We could not find a matching reservation. Please ask our staff for help.',
    errorLocked: (minutes) => `Too many attempts. Please try again in ${minutes} minutes, or ask our staff for help.`,
    errorNetwork: 'There is a connection problem. Please try again shortly, or ask our staff for help.',
    reviewTitle: 'Please check your reservation',
    reviewSpace: 'Space',
    reviewStart: 'Start',
    reviewEnd: 'End',
    reviewOptions: 'Options',
    reviewNoOptions: 'None',
    reviewPlan: 'Plan',
    reviewTotal: 'Reservation total',
    reviewEmail: 'Email',
    reviewPhone: 'Phone',
    reviewPlanNote: 'To change your plan, please ask our staff.',
    reviewConfirm: 'This is correct',
    handoffTitle: 'Thank you for confirming',
    handoffBody: 'Our staff will guide you through the rest. Please wait a moment.',
    quantity: (qty) => `× ${qty}`,
    dateTime: (month, day, time) => `${MONTH_SHORT_EN[month - 1]} ${day}, ${time}`
  }
};

const MONTH_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// 직원용 로그인 화면 (키오스크를 세팅하는 직원이 한 번만 봄)
export const STAFF_TEXT = {
  loginTitle: '키오스크 로그인 / キオスクのログイン',
  loginHint: '관리 화면의 계정 관리에서 만든 키오스크 계정으로 로그인해 주세요. / 管理画面のアカウント管理で作ったキオスク用アカウントでログインしてください。',
  loginId: 'ID',
  password: '비밀번호 / パスワード',
  submit: '로그인 / ログイン',
  failed: '로그인할 수 없습니다. ID와 비밀번호를 확인해 주세요. / ログインできません。IDとパスワードを確認してください。'
};
