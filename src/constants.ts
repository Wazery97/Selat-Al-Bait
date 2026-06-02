import { ItemStatus, Zone, Room, RoomStatus, User, UserRole, RoomType } from './types';

export const MOCK_USERS: User[] = [
  { id: '1', name: 'مدير النظام', username: 'admin', role: UserRole.ADMIN },
  { id: '2', name: 'مدير الفندق', username: 'manager', role: UserRole.MANAGER },
  { id: '3', name: 'محمد الوزيري (مراقب)', username: 'controller', role: UserRole.QUALITY_CONTROLLER },
  { id: '4', name: 'سارة أحمد (مشرفة)', username: 'supervisor', role: UserRole.QUALITY_SUPERVISOR },
  { id: '5', name: 'أحمد فني الصيانة', username: 'maintenance', role: UserRole.MAINTENANCE },
  { id: '6', name: 'موظف الاستقبال', username: 'reception', role: UserRole.RECEPTION },
  { id: '7', name: 'مسؤول الحجوزات', username: 'reserva', role: UserRole.RESERVATIONS },
];

const generateInitialRooms = (): Room[] => {
  const roomsList: Room[] = [];

  const getRoomTypeByNum = (num: string): RoomType => {
    const lastTwo = num.slice(-2);
    if (['01', '02', '03'].includes(lastTwo)) return RoomType.DOUBLE;
    if (['04', '05'].includes(lastTwo)) return RoomType.TRIPLE;
    if (['06', '07'].includes(lastTwo)) return RoomType.QUAD;
    if (['08', '09'].includes(lastTwo)) return RoomType.KING;
    return RoomType.EXECUTIVE;
  };

  // Floor 16
  const floor16Rooms = ['1601', '1602', '1603', '1604', '1605', '1607', '1608'];
  floor16Rooms.forEach(num => {
    roomsList.push({
      id: num,
      number: num,
      status: RoomStatus.DIRTY,
      type: getRoomTypeByNum(num),
    });
  });

  // Floor 15
  const floor15Rooms = ['1501', '1502', '1503', '1504', '1505', '1506', '1507', '1508', '1509', '1520', '1530'];
  floor15Rooms.forEach(num => {
    roomsList.push({
      id: num,
      number: num,
      status: RoomStatus.DIRTY,
      type: getRoomTypeByNum(num),
    });
  });

  // Floors 14 down to 1
  for (let floor = 14; floor >= 1; floor--) {
    const floorStr = String(floor);
    const suffixes = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '20'];
    suffixes.forEach(suffix => {
      const num = `${floorStr}${suffix}`;
      roomsList.push({
        id: num,
        number: num,
        status: RoomStatus.DIRTY,
        type: getRoomTypeByNum(num),
      });
    });
  }

  // Sort ascending by room number numerically
  return roomsList.sort((a, b) => parseInt(a.number, 10) - parseInt(b.number, 10));
};

export const INITIAL_ROOMS: Room[] = generateInitialRooms();

export const INITIAL_ZONES: Zone[] = [
  {
    id: 'entrance',
    name: 'المدخل',
    items: [
      { id: 'e1', label: 'عمل قفل ومقبض الباب', status: ItemStatus.PENDING },
      { id: 'e2', label: 'حالة مصد الباب', status: ItemStatus.PENDING },
      { id: 'e3', label: 'نظافة سطح وإطار الباب', status: ItemStatus.PENDING },
      { id: 'e4', label: 'قارئ بطاقة المفتاح الإلكتروني', status: ItemStatus.PENDING },
      { id: 'e5', label: 'إطار عزل الباب المحيطي', status: ItemStatus.PENDING },
      { id: 'e6', label: 'نظافة أرضية/سجاد المدخل', status: ItemStatus.PENDING },
      { id: 'e7', label: 'وضوح وأمان عدسة الباب (العين السحرية)', status: ItemStatus.PENDING },
      { id: 'e8', label: 'عمل مفاتيح الإضاءة', status: ItemStatus.PENDING },
      { id: 'e9', label: 'حالة طلاء الجدران/ورق الحائط', status: ItemStatus.PENDING },
      { id: 'e10', label: 'سطوع إضاءة المدخل', status: ItemStatus.PENDING },
    ],
  },
  {
    id: 'bathroom',
    name: 'الحمام',
    items: [
      { id: 'ba1', label: 'نظافة حوض الاستحمام (البانيو)', status: ItemStatus.PENDING },
      { id: 'ba2', label: 'تلميع رأس الدش والحنفيات', status: ItemStatus.PENDING },
      { id: 'ba3', label: 'نظافة مقعد وقاعدة المرحاض', status: ItemStatus.PENDING },
      { id: 'ba4', label: 'عمل السيفون', status: ItemStatus.PENDING },
      { id: 'ba5', label: 'نظافة الحوض وسطح الرخام', status: ItemStatus.PENDING },
      { id: 'ba6', label: 'وضوح ونظافة المرآة من الخطوط', status: ItemStatus.PENDING },
      { id: 'ba7', label: 'حالة حامل المناشف', status: ItemStatus.PENDING },
      { id: 'ba8', label: 'نظافة بلاط الأرضيات والترويبة', status: ItemStatus.PENDING },
      { id: 'ba9', label: 'كفاءة تصريف المياه', status: ItemStatus.PENDING },
      { id: 'ba10', label: 'حالة روب الاستحمام', status: ItemStatus.PENDING },
      { id: 'ba11', label: 'تجديد مستلزمات النظافة', status: ItemStatus.PENDING },
      { id: 'ba12', label: 'توفر المناديل وورق المرحاض', status: ItemStatus.PENDING },
      { id: 'ba13', label: 'مستوى ضجيج مروحة الشفط', status: ItemStatus.PENDING },
      { id: 'ba14', label: 'حالة ستارة الدش/الزجاج', status: ItemStatus.PENDING },
      { id: 'ba15', label: 'عمل الميزان/مجفف الشعر', status: ItemStatus.PENDING },
    ],
  },
  {
    id: 'bedroom',
    name: 'غرفة النوم',
    items: [
      { id: 'be1', label: 'شد البياضات ونظافتها', status: ItemStatus.PENDING },
      { id: 'be2', label: 'كمية الوسائد ونعومتها', status: ItemStatus.PENDING },
      { id: 'be3', label: 'الغبار على خلفية السرير', status: ItemStatus.PENDING },
      { id: 'be4', label: 'استقامة قاعدة المرتبة', status: ItemStatus.PENDING },
      { id: 'be5', label: 'نظافة أسطح الطاولات الجانبية', status: ItemStatus.PENDING },
      { id: 'be6', label: 'عمل أضواء القراءة', status: ItemStatus.PENDING },
      { id: 'be7', label: 'خزانة الملابس والعلّاقات', status: ItemStatus.PENDING },
      { id: 'be8', label: 'عمل الخزنة الشخصية', status: ItemStatus.PENDING },
      { id: 'be9', label: 'حالة المكواة وطاولة المكواة', status: ItemStatus.PENDING },
      { id: 'be10', label: 'ترتيب المكتب والكرسي', status: ItemStatus.PENDING },
      { id: 'be11', label: 'نظافة شاشة التلفاز والريموت', status: ItemStatus.PENDING },
      { id: 'be12', label: 'استجابة المكيف/التدفئة', status: ItemStatus.PENDING },
      { id: 'be13', label: 'نغمة الهاتف وسلك التوصيل', status: ItemStatus.PENDING },
      { id: 'be14', label: 'الغبار خلف الأثاث', status: ItemStatus.PENDING },
      { id: 'be15', label: 'كنس السجاد/تنظيف الأرضية', status: ItemStatus.PENDING },
    ],
  },
  {
    id: 'balcony',
    name: 'الشرفة',
    items: [
      { id: 'bl1', label: 'نظافة مجرى الباب المنزلق', status: ItemStatus.PENDING },
      { id: 'bl2', label: 'وضوح الزجاج والحواجز', status: ItemStatus.PENDING },
      { id: 'bl3', label: 'حالة الأثاث الخارجي', status: ItemStatus.PENDING },
      { id: 'bl4', label: 'كنس ومسح الأرضية', status: ItemStatus.PENDING },
      { id: 'bl5', label: 'إفراغ المنفضة/سلة المهملات', status: ItemStatus.PENDING },
      { id: 'bl6', label: 'حالة الجدار الخارجي', status: ItemStatus.PENDING },
      { id: 'bl7', label: 'نظافة فتحة تصريف المياه', status: ItemStatus.PENDING },
    ],
  },
  {
    id: 'amenities',
    name: 'المرافق والإضافات',
    items: [
      { id: 'am1', label: 'فحص جرد الميني بار', status: ItemStatus.PENDING },
      { id: 'am2', label: 'نظافة ماكينة القهوة والغلاية', status: ItemStatus.PENDING },
      { id: 'am3', label: 'نظافة الأكواب والأطباق', status: ItemStatus.PENDING },
      { id: 'am4', label: 'توفر القائمة والأدوات المكتبية', status: ItemStatus.PENDING },
      { id: 'am5', label: 'وجود حقيبة الغسيل والقائمة', status: ItemStatus.PENDING },
      { id: 'am6', label: 'حالة المجلات/الكتب الموفرة', status: ItemStatus.PENDING },
      { id: 'am7', label: 'توفر المياه المجانية', status: ItemStatus.PENDING },
      { id: 'am8', label: 'توفر الشباشب (Slippers)', status: ItemStatus.PENDING },
      { id: 'am9', label: 'توفر عدة الخياطة/تلميع الأحذية', status: ItemStatus.PENDING },
      { id: 'am10', label: 'هدية الترحيب/خطاب الترحيب', status: ItemStatus.PENDING },
    ],
  },
];
