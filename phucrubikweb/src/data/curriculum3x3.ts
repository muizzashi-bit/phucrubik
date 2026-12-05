/**
 * Canonical 3x3-only Default Catalog Data for PHUCRUBIKWEB
 * Includes the exact 4 required Membership Plans, Bank Settings, Learning Courses,
 * 9 Beginner Lessons, CFOP & Advanced Speedcubing Lessons, and F2L/OLL/PLL Algorithms.
 */

export interface MembershipPlanData {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  priceVnd: number;
  durationDays: number;
  tierLevel: number;
  color: string;
  icon: string;
  benefits: string[];
  isActive: boolean;
  isDefault: boolean;
}

export const DEFAULT_MEMBERSHIP_PLANS: MembershipPlanData[] = [
  {
    id: 'pro',
    code: 'PRO',
    name: 'PRO',
    subtitle: 'Dành cho người mới bắt đầu học Rubik 3x3.',
    priceVnd: 200000,
    durationDays: 30,
    tierLevel: 1,
    color: 'emerald',
    icon: 'Layers',
    isActive: true,
    isDefault: true,
    benefits: [
      'Học giải Rubik 3x3 cơ bản (9 bài từng bước)',
      'Hướng dẫn từng bước kèm mô phỏng trực quan',
      'Sử dụng Rubik Timer chuẩn WCA',
      'Tạo Scramble 3x3x3 hợp lệ không giới hạn',
      'Lưu lịch sử giải ở mức giới hạn (tối đa 50 lượt/phiên)',
      'Xem thành tích cá nhân cơ bản',
      'Học các kiến thức nền tảng ký hiệu xoay',
    ],
  },
  {
    id: 'premium',
    code: 'PREMIUM',
    name: 'PREMIUM',
    subtitle: 'Dành cho người muốn cải thiện tốc độ giải Rubik 3x3.',
    priceVnd: 500000,
    durationDays: 30,
    tierLevel: 2,
    color: 'sky',
    icon: 'Zap',
    isActive: true,
    isDefault: true,
    benefits: [
      'Toàn bộ quyền lợi gói PRO',
      'Học Cross nâng cao tối ưu dưới 8 bước',
      'Học F2L trực quan & công thức chuẩn',
      'Mở khóa toàn bộ hệ thống OLL cơ bản & rút gọn',
      'Mở khóa toàn bộ hệ thống PLL (21 trường hợp)',
      'Xem hình mô phỏng công thức theo từng bước',
      'Lưu lịch sử giải mở rộng (tối đa 500 lượt)',
      'Thống kê Ao5 & Ao12 chuẩn WCA',
      'Phân tích thành tích cơ bản theo thời gian',
    ],
  },
  {
    id: 'super_premium',
    code: 'SUPER_PREMIUM',
    name: 'SUPER PREMIUM',
    subtitle: 'Dành cho Speedcuber nâng cao chinh phục Sub-10.',
    priceVnd: 1000000,
    durationDays: 30,
    tierLevel: 3,
    color: 'violet',
    icon: 'Crown',
    isActive: true,
    isDefault: true,
    benefits: [
      'Toàn bộ quyền lợi gói PREMIUM',
      'Full F2L (41 trường hợp chuẩn & biến thể)',
      'Full OLL (57 công thức nhận diện nhanh)',
      'Full PLL (21 công thức tối ưu fingertricks)',
      'Advanced Cross, X-Cross & Multi-slotting',
      'Lookahead, Finger Tricks & Rotationless F2L',
      'Thống kê chuyên sâu Ao50 & Ao100',
      'Biểu đồ tiến bộ chi tiết theo phiên & thời gian',
      'Xuất báo cáo thành tích Timer ra file PDF',
      'Lịch sử giải không giới hạn & phân tích nâng cao',
    ],
  },
  {
    id: 'business_elite',
    code: 'BUSINESS_ELITE',
    name: 'BUSINESS ELITE',
    subtitle: 'Gói cao cấp nhất cho câu lạc bộ Rubik, trung tâm đào tạo & tổ chức thi đấu.',
    priceVnd: 2000000,
    durationDays: 30,
    tierLevel: 4,
    color: 'amber',
    icon: 'Trophy',
    isActive: true,
    isDefault: true,
    benefits: [
      'Toàn bộ quyền lợi gói SUPER PREMIUM',
      'Công cụ tổ chức giải Rubik 3x3 chuyên nghiệp',
      'Quản lý danh sách thí sinh & số báo danh',
      'Tạo phiếu thi RUBIK TIMER khổ A4 (5 phiếu/trang)',
      'Xuất báo cáo thi đấu & in phiếu trực tiếp',
      'Quản lý kết quả 5 lượt thi, Best Single & Ao5',
      'Thống kê thành tích nhiều thí sinh cùng lúc',
      'Quản lý hồ sơ cuộc thi & giám khảo bàn thi',
    ],
  },
];

export interface BankSettingsData {
  id: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  branch: string;
  qrCodeUrl: string;
  transferPrefix: string;
  instructions: string;
}

export const DEFAULT_BANK_SETTINGS: BankSettingsData = {
  id: 'default',
  bankName: 'Vietcombank (Ngân hàng TMCP Ngoại thương Việt Nam)',
  accountHolder: 'PHUCRUBIKWEB ACADEMY',
  accountNumber: '1029384756',
  branch: 'Chi nhánh TP. Hồ Chí Minh',
  qrCodeUrl: '',
  transferPrefix: 'PHUCRUBIK',
  instructions:
    'Chuyển khoản đúng số tiền và ghi chính xác nội dung chuyển khoản kèm mã giao dịch. Sau khi chuyển xong, nhấn "Tôi đã chuyển khoản" để gửi yêu cầu xác minh tới Admin.',
};

export interface LearningCourseData {
  id: string;
  level: 'BEGINNER' | 'CFOP' | 'ADVANCED';
  title: string;
  description: string;
  requiredTier: number;
  orderIndex: number;
}

export const DEFAULT_LEARNING_COURSES: LearningCourseData[] = [
  {
    id: 'course_beginner',
    level: 'BEGINNER',
    title: 'Cơ bản — Beginner Method',
    description: 'Lộ trình 9 bài học chuẩn cho người mới làm quen với Rubik 3x3 từ con số 0.',
    requiredTier: 0, // Free intro + Tier 1 PRO
    orderIndex: 1,
  },
  {
    id: 'course_cfop',
    level: 'CFOP',
    title: 'Rút gọn — Phương pháp CFOP',
    description: 'Làm chủ 4 giai đoạn Cross, F2L, OLL và PLL để rút ngắn thời gian xuống dưới 20 giây.',
    requiredTier: 2, // PREMIUM
    orderIndex: 2,
  },
  {
    id: 'course_advanced',
    level: 'ADVANCED',
    title: 'Siêu rút gọn — Advanced Speedcubing',
    description: 'Kỹ thuật đỉnh cao: X-Cross, Lookahead, Multi-slotting, Rotationless F2L và tối ưu TPS.',
    requiredTier: 3, // SUPER PREMIUM
    orderIndex: 3,
  },
];

export interface LearningLessonData {
  id: string;
  courseId: string;
  level: 'BEGINNER' | 'CFOP' | 'ADVANCED';
  category: string;
  orderIndex: number;
  title: string;
  summary: string;
  explanation: string;
  formula: string;
  setupMoves: string;
  imageUrl?: string;
  videoUrl?: string;
  requiredTier: number;
  isPublished: boolean;
}

export const DEFAULT_LEARNING_LESSONS: LearningLessonData[] = [
  // ==================== BEGINNER (9 BÀI HỌC) ====================
  {
    id: 'beg_01',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Nền tảng',
    orderIndex: 1,
    title: 'Bài 1: Cấu tạo Rubik 3x3',
    summary: 'Hiểu rõ 3 loại mảnh cấu thành khối Rubik 3x3: Tâm, Cạnh và Góc.',
    explanation:
      'Một khối Rubik 3x3 tiêu chuẩn gồm 26 mảnh ghép quanh trục lõi (Core): 6 viên Tâm (Center) cố định vị trí màu đối diện nhau (Trắng đối Vàng, Xanh lá đối Xanh dương, Đỏ đối Cam); 12 viên Cạnh (Edge) có 2 màu; và 8 viên Góc (Corner) có 3 màu. Viên Tâm quyết định màu sắc của toàn bộ mặt đó.',
    formula: 'R U R\' U\'',
    setupMoves: '',
    requiredTier: 0,
    isPublished: true,
  },
  {
    id: 'beg_02',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Nền tảng',
    orderIndex: 2,
    title: 'Bài 2: Tên các mặt U, D, L, R, F, B',
    summary: 'Quy ước gọi tên 6 mặt theo hướng nhìn chuẩn quốc tế WCA.',
    explanation:
      'Để đọc được mọi công thức Rubik 3x3 trên thế giới, ta quy ước: U (Up - Mặt trên), D (Down - Mặt dưới), L (Left - Mặt trái), R (Right - Mặt phải), F (Front - Mặt trước đối diện mắt), B (Back - Mặt sau). Quy ước màu chuẩn WCA đặt Trắng ở U và Xanh lá ở F (hoặc Vàng ở U khi giải tầng cuối).',
    formula: 'U R F D L B',
    setupMoves: '',
    requiredTier: 0,
    isPublished: true,
  },
  {
    id: 'beg_03',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Ký hiệu',
    orderIndex: 3,
    title: 'Bài 3: Ký hiệu xoay (Notation)',
    summary: 'Phân biệt xoay thuận chiều kim đồng hồ, ngược chiều (\') và xoay đôi (2).',
    explanation:
      'Ký hiệu chữ cái đơn (ví dụ: R, U, F) nghĩa là xoay mặt đó 90 độ theo chiều kim đồng hồ khi nhìn trực diện vào mặt đó. Ký hiệu có dấu phẩy (R\', U\', F\') là xoay ngược chiều kim đồng hồ 90 độ. Ký hiệu có số 2 (R2, U2, F2) là xoay 180 độ.',
    formula: "R U R' U' R' F R F'",
    setupMoves: "F R' F' R U R U' R'",
    requiredTier: 0,
    isPublished: true,
  },
  {
    id: 'beg_04',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Tầng 1',
    orderIndex: 4,
    title: 'Bài 4: Tạo dấu cộng trắng (White Cross)',
    summary: 'Đưa 4 viên cạnh Trắng tạo hình chữ thập đúng màu tâm bên cạnh.',
    explanation:
      'Đặt tâm Trắng hướng lên trên (hoặc xuống dưới khi quen). Đưa 4 viên cạnh có màu Trắng về quanh tâm Trắng sao cho màu thứ hai của mỗi viên cạnh trùng khớp với màu tâm của 4 mặt xung quanh (Xanh lá, Đỏ, Xanh dương, Cam). Nếu cạnh bị lật ngược tại vị trí đúng, dùng công thức lật cạnh.',
    formula: "F' U L' U'",
    setupMoves: "U L U' F",
    requiredTier: 1,
    isPublished: true,
  },
  {
    id: 'beg_05',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Tầng 1',
    orderIndex: 5,
    title: 'Bài 5: Hoàn thành tầng 1 (White Corners)',
    summary: 'Lắp 4 viên góc Trắng bằng chuỗi tay phải Sexy Move.',
    explanation:
      'Tìm viên góc có chứa màu Trắng ở tầng trên, xoay mặt U để đưa viên góc đó nằm ngay phía trên khe góc cần lắp (giữa 2 tâm màu tương ứng). Lặp lại chuỗi 4 bước tay phải R U R\' U\' từ 1 đến 5 lần cho tới khi viên góc nằm khớp vào tầng 1.',
    formula: "R U R' U'",
    setupMoves: "U R U' R'",
    requiredTier: 1,
    isPublished: true,
  },
  {
    id: 'beg_06',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Tầng 2',
    orderIndex: 6,
    title: 'Bài 6: Giải tầng 2 (Middle Layer Edges)',
    summary: 'Đưa 4 viên cạnh không chứa màu Vàng vào đúng khe tầng giữa.',
    explanation:
      'Lật ngược khối để mặt Trắng xuống dưới (D), mặt Vàng lên trên (U). Tìm viên cạnh ở tầng U không có màu Vàng. Xoay tầng U để màu mặt bên của cạnh khớp với tâm cùng màu tạo thành chữ T ngược. Nếu cạnh cần đưa sang phải dùng công thức sang phải; nếu sang trái dùng công thức đối xứng sang trái.',
    formula: "U R U' R' U' F' U F",
    setupMoves: "F' U' F U R U R' U'",
    requiredTier: 1,
    isPublished: true,
  },
  {
    id: 'beg_07',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Tầng 3',
    orderIndex: 7,
    title: 'Bài 7: Tạo dấu cộng vàng (Yellow Cross)',
    summary: 'Biến đổi mặt Vàng từ Chấm -> Chữ L ngược -> Đường thẳng -> Dấu cộng.',
    explanation:
      'Quan sát các viên cạnh Vàng trên mặt U (bỏ qua các góc). Áp dụng công thức F R U R\' U\' F\' để chuyển qua các trạng thái: Chấm -> Chữ L (đặt ở góc 9 giờ - 12 giờ) -> Đường thẳng ngang -> Dấu cộng vàng hoàn chỉnh.',
    formula: "F R U R' U' F'",
    setupMoves: "F U R U' R' F'",
    requiredTier: 1,
    isPublished: true,
  },
  {
    id: 'beg_08',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Tầng 3',
    orderIndex: 8,
    title: 'Bài 8: Hoàn thành mặt vàng (Orient Last Layer)',
    summary: 'Sử dụng công thức Sune để đưa toàn bộ mặt trên về màu Vàng.',
    explanation:
      'Sau khi có dấu cộng vàng, dùng công thức Sune (R U R\' U R U2 R\') để lật các viên góc Vàng. Nếu thấy hình con Cá (1 góc Vàng ở mặt trên), đặt đầu cá hướng về góc dưới bên trái (vị trí Front-Left) rồi thực hiện Sune.',
    formula: "R U R' U R U2 R'",
    setupMoves: "R U2 R' U' R U' R'",
    requiredTier: 1,
    isPublished: true,
  },
  {
    id: 'beg_09',
    courseId: 'course_beginner',
    level: 'BEGINNER',
    category: 'Tầng 3',
    orderIndex: 9,
    title: 'Bài 9: Hoàn thành tầng cuối (Permute Last Layer)',
    summary: 'Hoán vị góc và hoán vị cạnh tầng cuối để hoàn tất khối Rubik 3x3.',
    explanation:
      'Bước cuối cùng gồm 2 phần: (1) Đưa các góc tầng cuối về đúng vị trí màu bằng công thức hoán vị góc (đặt 2 góc đúng màu về mặt Back); (2) Đưa các cạnh tầng cuối về đúng vị trí bằng công thức Ua-Perm (đặt mặt đã hoàn thành hoàn toàn về phía sau Back).',
    formula: "R U' R U R U R U' R' U' R2",
    setupMoves: "R2 U R U R' U' R' U' R' U R'",
    requiredTier: 1,
    isPublished: true,
  },

  // ==================== CFOP RÚT GỌN ====================
  {
    id: 'cfop_cross',
    courseId: 'course_cfop',
    level: 'CFOP',
    category: 'CROSS',
    orderIndex: 1,
    title: 'Cross: Tối ưu dấu cộng dưới 8 bước',
    summary: 'Giải Cross trực tiếp ở mặt đáy (D) trong thời gian Inspection 15 giây.',
    explanation:
      'Thay vì làm dấu cộng trên mặt trắng rồi lật xuống, Speedcuber giải thẳng Cross ở mặt đáy D. Học cách đặt 4 cạnh theo mối quan hệ màu tương đối (Đỏ đối Cam, Xanh lá đối Xanh dương) trước khi căn chỉnh bằng 1 bước D/D\' cuối cùng.',
    formula: "R' F R D' L F'",
    setupMoves: "F L' D R' F' R",
    requiredTier: 2,
    isPublished: true,
  },
  {
    id: 'cfop_f2l',
    courseId: 'course_cfop',
    level: 'CFOP',
    category: 'F2L',
    orderIndex: 2,
    title: 'F2L: Ghép cặp Góc-Cạnh tầng 1 & 2',
    summary: 'Giải đồng thời tầng 1 và tầng 2 thay vì tách riêng từng tầng.',
    explanation:
      'F2L (First Two Layers) ghép 1 viên góc Trắng với 1 viên cạnh tầng giữa thành 1 cặp rồi đưa thẳng vào khe (Slot). Có 3 nguyên lý cơ bản: Tách cặp ở tầng U, Đưa vào khe khi khác màu mặt trên, và Giấu góc để ghép cặp khi cùng màu mặt trên.',
    formula: "U R U' R' U' F' U F",
    setupMoves: "F' U' F U R U R' U'",
    requiredTier: 2,
    isPublished: true,
  },
  {
    id: 'cfop_oll',
    courseId: 'course_cfop',
    level: 'CFOP',
    category: 'OLL',
    orderIndex: 3,
    title: 'OLL: 2-Look & Full OLL (57 trường hợp)',
    summary: 'Định hướng toàn bộ mặt Vàng tầng cuối chỉ với 1 công thức duy nhất.',
    explanation:
      'OLL (Orientation of the Last Layer) giúp toàn bộ mặt trên chuyển sang màu Vàng. Khi mới chuyển sang CFOP, bạn học 2-Look OLL (3 công thức dấu cộng + 7 công thức góc), sau đó mở rộng dần lên Full 57 OLL theo từng nhóm hình dạng: Cross, T, C, W, P, L và Dot.',
    formula: "R U2 R2 F R F' U2 R' F R F'",
    setupMoves: "F R' F' R U2 F R' F' R2 U2 R'",
    requiredTier: 2,
    isPublished: true,
  },
  {
    id: 'cfop_pll',
    courseId: 'course_cfop',
    level: 'CFOP',
    category: 'PLL',
    orderIndex: 4,
    title: 'PLL: Hoán vị tầng cuối (21 trường hợp)',
    summary: 'Hoàn thành khối Rubik 3x3 chỉ trong 1 bước nhìn sau OLL.',
    explanation:
      'PLL (Permutation of the Last Layer) sắp xếp các góc và cạnh tầng cuối về đúng vị trí hoàn chỉnh mà không làm hỏng mặt Vàng. Nhóm cơ bản gồm T-Perm, Y-Perm, Ua, Ub, H, Z và dần mở khóa toàn bộ 21 trường hợp PLL.',
    formula: "R U R' U' R' F R2 U' R' U' R U R' F'",
    setupMoves: "F R U' R' U R U R2 F' R U R U' R'",
    requiredTier: 2,
    isPublished: true,
  },

  // ==================== ADVANCED SPEEDCUBING (SIÊU RÚT GỌN) ====================
  {
    id: 'adv_01',
    courseId: 'course_advanced',
    level: 'ADVANCED',
    category: 'Advanced Cross',
    orderIndex: 1,
    title: 'Advanced Cross & X-Cross',
    summary: 'Lên kế hoạch toàn bộ Cross + cặp F2L đầu tiên ngay trong 15s quan sát.',
    explanation:
      'X-Cross (Extended Cross) bảo toàn hoặc lắp sẵn 1 cặp F2L trong quá trình giải Cross dưới đáy. Kỹ thuật này giúp tiết kiệm 4–7 bước xoay và chuyển ngay sang cặp F2L thứ 2 với độ mượt tối đa.',
    formula: "D R' F R D2 L U' L'",
    setupMoves: "L U L' D2 R' F' R D'",
    requiredTier: 3,
    isPublished: true,
  },
  {
    id: 'adv_02',
    courseId: 'course_advanced',
    level: 'ADVANCED',
    category: 'Advanced F2L',
    orderIndex: 2,
    title: 'Advanced F2L, Multi-slotting & Rotationless',
    summary: 'Giải khe sau (Back slots), giảm xoay khối (y/y\') và ghép đồng thời 2 cặp.',
    explanation:
      'Rotationless F2L sử dụng các bước F/F\', r/r\' và khe sau (BR, BL) để loại bỏ động tác xoay toàn bộ khối (Cube Rotation). Multi-slotting tận dụng lúc chèn cặp hiện tại để tự động tách hoặc ghép cặp F2L kế tiếp.',
    formula: "R' F R F' R U' R' U R U' R'",
    setupMoves: "R U R' U' R U R' F R' F' R",
    requiredTier: 3,
    isPublished: true,
  },
  {
    id: 'adv_03',
    courseId: 'course_advanced',
    level: 'ADVANCED',
    category: 'Lookahead & TPS',
    orderIndex: 3,
    title: 'Lookahead, Finger Tricks & TPS Optimization',
    summary: 'Duy trì nhịp xoay liên tục không dừng (No Pause) và tối ưu tốc độ TPS.',
    explanation:
      'Lookahead là khả năng dùng mắt theo dõi cặp F2L tiếp theo trong lúc tay đang thực hiện cặp hiện tại một cách vô thức (Muscle Memory). Kết hợp Finger Tricks bằng ngón trỏ đẩy U2 đôi (Double Flick) và ngón áp út đẩy D/D\' giúp đẩy TPS lên 7–10 turns/giây.',
    formula: "R U R' U' R' F R2 U' R' U' R U R' F'",
    setupMoves: "F R U' R' U R U R2 F' R U R U' R'",
    requiredTier: 3,
    isPublished: true,
  },
  {
    id: 'adv_04',
    courseId: 'course_advanced',
    level: 'ADVANCED',
    category: 'Last Layer Opt',
    orderIndex: 4,
    title: 'Last Layer Optimization & Luyện phản xạ',
    summary: 'Nhận diện PLL 2 mặt (2-Sided PLL Recognition), AUF và ZBLL nhập môn.',
    explanation:
      'Thay vì xoay U để nhìn 4 mặt trước khi làm PLL, kỹ thuật 2-Sided Recognition giúp nhận diện chính xác cả 21 trường hợp PLL chỉ bằng cách nhìn mặt Front và Right, đồng thời dự đoán bước AUF (Adjust U Face) cuối cùng để kết thúc ngay lập tức.',
    formula: "R U R' F' R U R' U' R' F R2 U' R' U'",
    setupMoves: "U R U R2 F' R U R U' R' F R U' R'",
    requiredTier: 3,
    isPublished: true,
  },
];

export interface AlgorithmData {
  id: string;
  category: 'CROSS' | 'F2L' | 'OLL' | 'PLL';
  code: string;
  name: string;
  groupName: string;
  algorithm: string;
  setupMoves: string;
  recognitionTip: string;
  requiredTier: number;
  orderIndex: number;
}

export const DEFAULT_ALGORITHMS: AlgorithmData[] = [
  // CROSS
  {
    id: 'alg_cross_1',
    category: 'CROSS',
    code: 'CR-01',
    name: 'Lật cạnh Cross tại chỗ',
    groupName: 'Cross Cơ bản',
    algorithm: "F' U L' U'",
    setupMoves: "U L U' F",
    recognitionTip: 'Cạnh trắng nằm đúng khe nhưng bị lật ngược màu.',
    requiredTier: 1,
    orderIndex: 1,
  },
  {
    id: 'alg_cross_2',
    category: 'CROSS',
    code: 'CR-02',
    name: 'Chèn cạnh Cross liên hoàn (D-Move)',
    groupName: 'Advanced Cross',
    algorithm: "R' F R D'",
    setupMoves: "D R' F' R",
    recognitionTip: 'Xoay mặt đáy D để đón cạnh mà không cần sửa từng bước.',
    requiredTier: 2,
    orderIndex: 2,
  },

  // F2L
  {
    id: 'alg_f2l_01',
    category: 'F2L',
    code: 'F2L-01',
    name: 'Chèn cặp cơ bản (Tay phải)',
    groupName: 'Ghép sẵn',
    algorithm: "U R U' R'",
    setupMoves: "R U R' U'",
    recognitionTip: 'Góc và cạnh đã tách, trắng hướng mặt phải.',
    requiredTier: 2,
    orderIndex: 1,
  },
  {
    id: 'alg_f2l_02',
    category: 'F2L',
    code: 'F2L-02',
    name: 'Chèn cặp vào khe trước (F-Insert)',
    groupName: 'Ghép sẵn',
    algorithm: "U' F' U F",
    setupMoves: "F' U' F U",
    recognitionTip: 'Trắng hướng mặt trước, ghép cặp bằng tay trái.',
    requiredTier: 2,
    orderIndex: 2,
  },
  {
    id: 'alg_f2l_04',
    category: 'F2L',
    code: 'F2L-04',
    name: 'Cặp dính nhau khác màu trên',
    groupName: 'Tách cặp',
    algorithm: "R U R' U2 R U' R' U R U' R'",
    setupMoves: "R U R' U' R U R' U2 R U' R'",
    recognitionTip: 'Góc và cạnh dính nhau nhưng bị ngược hướng.',
    requiredTier: 2,
    orderIndex: 3,
  },
  {
    id: 'alg_f2l_17',
    category: 'F2L',
    code: 'F2L-17',
    name: 'Trắng hướng lên trên (Top White)',
    groupName: 'Trắng lên trên',
    algorithm: "R U2 R' U' R U R'",
    setupMoves: "R U' R' U R U2 R'",
    recognitionTip: 'Mặt trắng của góc hướng lên trên, cạnh nằm đối diện.',
    requiredTier: 2,
    orderIndex: 4,
  },
  {
    id: 'alg_f2l_27',
    category: 'F2L',
    code: 'F2L-27',
    name: 'Góc nằm sẵn trong khe (Lật sai)',
    groupName: 'Góc trong khe',
    algorithm: "R U' R' U R U' R'",
    setupMoves: "R U R' U' R U R'",
    recognitionTip: 'Góc đã ở khe dưới nhưng trắng hướng mặt phải.',
    requiredTier: 3,
    orderIndex: 5,
  },
  {
    id: 'alg_f2l_38',
    category: 'F2L',
    code: 'F2L-38',
    name: 'Rotationless Back-Slot Insert',
    groupName: 'Advanced F2L',
    algorithm: "R' F R F' R U' R' U R U' R'",
    setupMoves: "R U R' U' R U R' F R' F' R",
    recognitionTip: 'Chèn cặp vào khe mà không cần xoay khối y/y\'.',
    requiredTier: 3,
    orderIndex: 6,
  },

  // OLL
  {
    id: 'alg_oll_21',
    category: 'OLL',
    code: 'OLL 21',
    name: 'Cross (H-Shape)',
    groupName: '2-Look OLL (Góc)',
    algorithm: "R U2 R' U' R U R' U' R U' R'",
    setupMoves: "R U R' U R U' R' U R U2 R'",
    recognitionTip: 'Đã có dấu cộng vàng, 2 cặp đèn pha đối diện nhau.',
    requiredTier: 2,
    orderIndex: 1,
  },
  {
    id: 'alg_oll_22',
    category: 'OLL',
    code: 'OLL 22',
    name: 'Cross (Pi-Shape)',
    groupName: '2-Look OLL (Góc)',
    algorithm: "R U2 R2 U' R2 U' R2 U2 R",
    setupMoves: "R' U2 R2 U R2 U R2 U2 R'",
    recognitionTip: 'Dấu cộng vàng, 1 cặp đèn pha bên trái và 2 góc tách bên phải.',
    requiredTier: 2,
    orderIndex: 2,
  },
  {
    id: 'alg_oll_23',
    category: 'OLL',
    code: 'OLL 23',
    name: 'Headlights (Chữ U)',
    groupName: '2-Look OLL (Góc)',
    algorithm: "R2 D R' U2 R D' R' U2 R'",
    setupMoves: "R U2 R D R' U2 R D' R2",
    recognitionTip: '2 góc mặt trên đã vàng, 2 góc còn lại thành cặp đèn pha phía trước.',
    requiredTier: 2,
    orderIndex: 3,
  },
  {
    id: 'alg_oll_26',
    category: 'OLL',
    code: 'OLL 26',
    name: 'Antisune',
    groupName: '2-Look OLL (Góc)',
    algorithm: "R U2 R' U' R U' R'",
    setupMoves: "R U R' U R U2 R'",
    recognitionTip: 'Hình con cá hướng về góc trên phải.',
    requiredTier: 2,
    orderIndex: 4,
  },
  {
    id: 'alg_oll_27',
    category: 'OLL',
    code: 'OLL 27',
    name: 'Sune',
    groupName: '2-Look OLL (Góc)',
    algorithm: "R U R' U R U2 R'",
    setupMoves: "R U2 R' U' R U' R'",
    recognitionTip: 'Hình con cá kinh điển hướng về góc dưới trái.',
    requiredTier: 2,
    orderIndex: 5,
  },
  {
    id: 'alg_oll_45',
    category: 'OLL',
    code: 'OLL 45',
    name: 'T-Shape (Tạo dấu cộng)',
    groupName: '2-Look OLL (Cạnh)',
    algorithm: "F R U R' U' F'",
    setupMoves: "F U R U' R' F'",
    recognitionTip: 'Thanh ngang vàng 3 ô ở giữa kèm 2 đèn pha bên trái.',
    requiredTier: 2,
    orderIndex: 6,
  },
  {
    id: 'alg_oll_01',
    category: 'OLL',
    code: 'OLL 01',
    name: 'Runway (Dot Case)',
    groupName: 'Full OLL (Dot)',
    algorithm: "R U2 R2 F R F' U2 R' F R F'",
    setupMoves: "F R' F' R U2 F R' F' R2 U2 R'",
    recognitionTip: 'Không có cạnh nào lật đúng trên mặt vàng (Dot case).',
    requiredTier: 3,
    orderIndex: 7,
  },
  {
    id: 'alg_oll_33',
    category: 'OLL',
    code: 'OLL 33',
    name: 'T-Key',
    groupName: 'Full OLL (T-Shape)',
    algorithm: "R U R' U' R' F R F'",
    setupMoves: "F R' F' R U R U' R'",
    recognitionTip: 'Sexy Move + Sledgehammer cực nhanh.',
    requiredTier: 3,
    orderIndex: 8,
  },

  // PLL
  {
    id: 'alg_pll_t',
    category: 'PLL',
    code: 'T-Perm',
    name: 'T Permutation',
    groupName: 'Hoán vị kề',
    algorithm: "R U R' U' R' F R2 U' R' U' R U R' F'",
    setupMoves: "F R U' R' U R U R2 F' R U R U' R'",
    recognitionTip: 'Đèn pha ở bên trái kèm 2 khối 2x1 đối xứng tạo hình chữ T.',
    requiredTier: 2,
    orderIndex: 1,
  },
  {
    id: 'alg_pll_ua',
    category: 'PLL',
    code: 'Ua-Perm',
    name: 'Ua Permutation (3 cạnh ngược chiều)',
    groupName: 'Hoán vị cạnh (EPLL)',
    algorithm: "R U' R U R U R U' R' U' R2",
    setupMoves: "R2 U R U R' U' R' U' R' U R'",
    recognitionTip: '1 mặt đầy màu đặt ở sau, 3 cạnh còn lại xoay ngược chiều kim đồng hồ.',
    requiredTier: 2,
    orderIndex: 2,
  },
  {
    id: 'alg_pll_ub',
    category: 'PLL',
    code: 'Ub-Perm',
    name: 'Ub Permutation (3 cạnh thuận chiều)',
    groupName: 'Hoán vị cạnh (EPLL)',
    algorithm: "R2 U R U R' U' R' U' R' U R'",
    setupMoves: "R U' R U R U R U' R' U' R2",
    recognitionTip: '1 mặt đầy màu đặt ở sau, 3 cạnh xoay thuận chiều kim đồng hồ.',
    requiredTier: 2,
    orderIndex: 3,
  },
  {
    id: 'alg_pll_h',
    category: 'PLL',
    code: 'H-Perm',
    name: 'H Permutation (Đổi 2 cặp cạnh đối)',
    groupName: 'Hoán vị cạnh (EPLL)',
    algorithm: "M2 U M2 U2 M2 U M2",
    setupMoves: "M2 U' M2 U2 M2 U' M2",
    recognitionTip: '4 góc đúng, 4 cạnh đối màu nhau hoàn toàn.',
    requiredTier: 2,
    orderIndex: 4,
  },
  {
    id: 'alg_pll_z',
    category: 'PLL',
    code: 'Z-Perm',
    name: 'Z Permutation (Đổi 2 cặp cạnh kề)',
    groupName: 'Hoán vị cạnh (EPLL)',
    algorithm: "M2 U M2 U M' U2 M2 U2 M' U2",
    setupMoves: "U2 M U2 M2 U2 M U' M2 U' M2",
    recognitionTip: '4 góc đúng, 2 cặp cạnh kề đổi chéo nhau.',
    requiredTier: 2,
    orderIndex: 5,
  },
  {
    id: 'alg_pll_y',
    category: 'PLL',
    code: 'Y-Perm',
    name: 'Y Permutation (Đổi chéo góc & cạnh)',
    groupName: 'Hoán vị chéo',
    algorithm: "F R U' R' U' R U R' F' R U R' U' R' F R F'",
    setupMoves: "F R' F' R U R U' R' F R U' R' U R U R' F'",
    recognitionTip: '2 khối 2x1 kề góc trước trái, không có đèn pha.',
    requiredTier: 2,
    orderIndex: 6,
  },
  {
    id: 'alg_pll_jb',
    category: 'PLL',
    code: 'Jb-Perm',
    name: 'Jb Permutation',
    groupName: 'Full PLL',
    algorithm: "R U R' F' R U R' U' R' F R2 U' R' U'",
    setupMoves: "U R U R2 F' R U R U' R' F R U' R'",
    recognitionTip: '1 thanh 3 ô hoàn chỉnh bên trái + 2 khối 2x1 kề nhau.',
    requiredTier: 3,
    orderIndex: 7,
  },
  {
    id: 'alg_pll_aa',
    category: 'PLL',
    code: 'Aa-Perm',
    name: 'Aa Permutation (3 góc)',
    groupName: 'Full PLL',
    algorithm: "x R' U R' D2 R U' R' D2 R2 x'",
    setupMoves: "x R2 D2 R U R' D2 R U' R x'",
    recognitionTip: 'Khối 2x2x1 nằm ở góc trước trái, đèn pha ở bên phải.',
    requiredTier: 3,
    orderIndex: 8,
  },
];
