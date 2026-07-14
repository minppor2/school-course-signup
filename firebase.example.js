// Firebase Console > 프로젝트 설정 > 내 앱에서 발급받은 값으로 교체하세요.
export const firebaseConfig = {
  apiKey: "AIzaSyAZ-QOgNwgsSswZETo3CJXXDETPe7OXKf4",
  authDomain: "school-course-signup.firebaseapp.com",
  projectId: "school-course-signup",
  storageBucket: "school-course-signup.firebasestorage.app",
  messagingSenderId: "884514654278",
  appId: "1:884514654278:web:40cb66d68a6fbe72996247",
  measurementId: "G-BVW0YV2SSM"
};

// 실제 신청은 반드시 Firestore transaction 안에서 처리해야 합니다.
// 1) 과목 문서를 다시 읽어 잔여석 확인
// 2) 학생의 기수/카테고리/시간 중복 확인
// 3) enrollment 문서 생성과 taken 증가를 한 transaction으로 커밋
