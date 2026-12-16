import React from 'react';

interface DepartmentCard {
  id: string;
  name: string;
  dept: 'all' | 'medicines' | 'cosmetics' | 'mens';
  category: string;
  image: string;
  fallbackCount?: number;
}

interface DepartmentGridProps {
  selectedDept: 'all' | 'medicines' | 'cosmetics' | 'mens';
  selectedCategory: string;
  onSelect: (dept: 'all' | 'medicines' | 'cosmetics' | 'mens', category: string) => void;
  deptCounts?: {
    all: number;
    medicines: number;
    cosmetics: number;
    mens: number;
  };
  categoryCounts?: Record<string, number>;
}

export const DepartmentGrid: React.FC<DepartmentGridProps> = ({
  selectedDept,
  selectedCategory,
  onSelect,
  deptCounts,
  categoryCounts = {}
}) => {
  // The exact 8 department cards matching the user screenshot Untitled_b4a3180f.jpg
  const cards: DepartmentCard[] = [
    {
      id: 'medicines_main',
      name: 'قسم الادوية',
      dept: 'medicines',
      category: 'all',
      image: '/assets/categories/medicines.jpg',
      fallbackCount: deptCounts?.medicines
    },
    {
      id: 'syrup_card',
      name: 'قسم ادوية الشراب',
      dept: 'medicines',
      category: 'syrup',
      image: '/assets/categories/syrup.jpg',
      fallbackCount: categoryCounts['syrup'] || 1
    },
    {
      id: 'antibiotics_card',
      name: 'قسم مضادات حيويه',
      dept: 'medicines',
      category: 'antibiotic',
      image: '/assets/categories/antibiotics.jpg',
      fallbackCount: categoryCounts['antibiotic'] || 6
    },
    {
      id: 'baby_care_card',
      name: 'العناية بالأم والطفل',
      dept: 'cosmetics',
      category: 'baby_care',
      image: '/assets/categories/baby_care.jpg',
      fallbackCount: categoryCounts['baby_care'] || 35
    },
    {
      id: 'cosmetics_main',
      name: 'مستحضرات التجميل',
      dept: 'cosmetics',
      category: 'all',
      image: '/assets/categories/cosmetics.jpg',
      fallbackCount: deptCounts?.cosmetics
    },
    {
      id: 'skincare_card',
      name: 'العناية بالبشرة والوجه',
      dept: 'cosmetics',
      category: 'creams_moisturizer',
      image: '/assets/categories/skincare.jpg',
      fallbackCount: (categoryCounts['creams_moisturizer'] || 0) + (categoryCounts['cleanser_face'] || 0) || undefined
    },
    {
      id: 'mens_card',
      name: 'صحة وحيوية الرجل',
      dept: 'mens',
      category: 'all',
      image: '/assets/categories/mens.jpg',
      fallbackCount: deptCounts?.mens
    },
    {
      id: 'hair_card',
      name: 'العناية بالشعر',
      dept: 'cosmetics',
      category: 'hair_shampoo',
      image: '/assets/categories/hair.jpg',
      fallbackCount: categoryCounts['hair_shampoo'] || undefined
    }
  ];

  const handleCardClick = (card: DepartmentCard) => {
    onSelect(card.dept, card.category);
    // Smooth scroll to products section
    const elem = document.getElementById('products-section');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="my-6">
      {/* Section Header */}
      <div className="text-center mb-5">
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-[#0755b8] tracking-tight">
          ابحث بالقسم
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
          اختر القسم المطلوب لتصفح الأدوية والمستلزمات المتوفرة بصيدلية د. هبه الشواربي
        </p>
      </div>

      {/* 8-Card Grid matching Untitled_b4a3180f.jpg */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
        {cards.map((card) => {
          const isSelected =
            (card.category === 'all' && selectedDept === card.dept && selectedCategory === 'all') ||
            (card.category !== 'all' && selectedDept === card.dept && selectedCategory === card.category);

          const count = card.fallbackCount;

          return (
            <div
              key={card.id}
              onClick={() => handleCardClick(card)}
              className={`group bg-white border-2 rounded-2xl sm:rounded-3xl p-2.5 sm:p-3 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'border-[#0755b8] ring-2 ring-blue-200 shadow-md bg-blue-50/20'
                  : 'border-[#bcdcfa] hover:border-[#0755b8]'
              }`}
            >
              {/* Image Container */}
              <div className="w-full h-32 sm:h-40 md:h-44 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-100 mb-2.5 relative flex items-center justify-center">
                <img
                  src={card.image}
                  alt={card.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                  onError={(e) => {
                    // Fallback to placeholder if image fails to load
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>

              {/* Department Button Label */}
              <button
                type="button"
                className={`w-full py-2.5 px-2.5 rounded-xl text-center font-bold text-xs sm:text-sm transition-all duration-150 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs ${
                  isSelected
                    ? 'bg-[#f20c69] text-white'
                    : 'bg-[#0755b8] hover:bg-[#053f8a] text-white'
                }`}
              >
                <span>{card.name}</span>
                {typeof count === 'number' && count > 0 && (
                  <span className="text-[11px] font-bold text-blue-100">
                    ({count})
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
