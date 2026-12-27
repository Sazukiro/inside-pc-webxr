// Двуязычные данные о комплектующих. Все тексты — авторские.
// Структура: PARTS[id][lang] = { title, label, tag, description, facts[], hint }.
export const PARTS = {
  board: {
    ru: {
      title: 'Материнская плата', label: 'Материнская плата', tag: 'Основа системы',
      description: 'Соединяет процессор, память, накопители и видеокарту в единую систему. Через плату проходят сигналы управления и питание компонентов.',
      facts: ['Сокет процессора', 'Слоты DIMM', 'Слот PCIe ×16', 'Разъёмы M.2 и SATA'],
      hint: 'Установите материнскую плату в корпус первой — на неё ставятся остальные компоненты.'
    },
    en: {
      title: 'Motherboard', label: 'Motherboard', tag: 'System foundation',
      description: 'Connects the CPU, memory, storage and graphics card into one system. Control signals and power for the components travel through the board.',
      facts: ['CPU socket', 'DIMM slots', 'PCIe ×16 slot', 'M.2 and SATA ports'],
      hint: 'Install the motherboard first — the other components are mounted on it.'
    }
  },
  cpu: {
    ru: {
      title: 'Процессор', label: 'Процессор', tag: 'Вычисления',
      description: 'Выполняет команды программ: арифметические операции, логику и управление остальными устройствами. Устанавливается в сокет на материнской плате.',
      facts: ['Ядра и кэш', 'Ключ-треугольник на контактах', 'Тепло отводит кулер'],
      hint: 'Найдите процессор на столе и установите его в сокет.'
    },
    en: {
      title: 'CPU', label: 'CPU', tag: 'Computing',
      description: 'Executes program instructions: arithmetic, logic and control of the other devices. It is installed into the socket on the motherboard.',
      facts: ['Cores and cache', 'Triangle alignment key', 'The cooler removes its heat'],
      hint: 'Find the CPU on the workbench and install it into the socket.'
    }
  },
  cooler: {
    ru: {
      title: 'Кулер', label: 'Кулер', tag: 'Охлаждение',
      description: 'Отводит тепло от процессора: радиатор забирает его у кристалла, вентилятор рассеивает в окружающий воздух.',
      facts: ['Радиатор и вентилятор', 'Две защёлки крепления', 'Кабель к разъёму CPU_FAN'],
      hint: 'Установите кулер после процессора — он крепится поверх него.'
    },
    en: {
      title: 'CPU Cooler', label: 'CPU Cooler', tag: 'Cooling',
      description: 'Removes heat from the CPU: the heatsink takes it from the die and the fan dissipates it into the air.',
      facts: ['Heatsink and fan', 'Two mounting clips', 'Cable to the CPU_FAN header'],
      hint: 'Install the CPU cooler after the processor — it mounts on top of it.'
    }
  },
  ram: {
    ru: {
      title: 'Оперативная память (ОЗУ)', label: 'Оперативная память (ОЗУ)', tag: 'Быстрая память',
      description: 'Хранит данные и программы, с которыми процессор работает в данный момент. Быстро отдаёт данные, но теряет содержимое при выключении питания.',
      facts: ['Две планки в слотах DIMM', 'Ключ не даёт вставить неправильно', 'Фиксируются до щелчка'],
      hint: 'Найдите планки памяти на столе и установите их в слоты DIMM.'
    },
    en: {
      title: 'RAM', label: 'RAM', tag: 'Fast memory',
      description: 'Stores the data and programs the CPU is working with right now. It delivers data quickly but loses its contents when power is turned off.',
      facts: ['Two modules in DIMM slots', 'Keyed to prevent wrong insertion', 'Snap in until they click'],
      hint: 'Find the RAM modules on the workbench and install them into the DIMM slots.'
    }
  },
  ssd: {
    ru: {
      title: 'SSD-накопитель', label: 'SSD-накопитель', tag: 'Хранение данных',
      description: 'Энергонезависимая память: хранит операционную систему, программы и файлы после выключения компьютера. В модели используется компактный накопитель M.2.',
      facts: ['Формат M.2', 'Крепится винтом', 'Высокая скорость обмена'],
      hint: 'Найдите SSD на столе и установите его в разъём M.2.'
    },
    en: {
      title: 'SSD / NVMe', label: 'SSD / NVMe', tag: 'Data storage',
      description: 'Non-volatile storage: keeps the operating system, programs and files after the computer is powered off. This model uses a compact M.2 drive.',
      facts: ['M.2 form factor', 'Secured by a screw', 'High data transfer speed'],
      hint: 'Find the SSD on the workbench and install it into the M.2 slot.'
    }
  },
  hdd: {
    ru: {
      title: 'Жёсткий диск', label: 'Жёсткий диск', tag: 'Долговременное хранение',
      description: 'Накопитель на магнитных пластинах для хранения больших объёмов данных. В модели он уже установлен и служит дополнительным примером устройства хранения.',
      facts: ['Магнитные пластины и головки', 'Подключается кабелем SATA', 'Используется для архивов'],
      hint: 'Жёсткий диск уже установлен в корпусе; он не входит в основной сценарий сборки.'
    },
    en: {
      title: 'HDD', label: 'HDD', tag: 'Long-term storage',
      description: 'A magnetic-disk drive for storing large amounts of data. In this model it is already installed and serves as an additional storage example.',
      facts: ['Magnetic platters and heads', 'Connects with a SATA cable', 'Used for archives'],
      hint: 'The HDD is already installed in the case; it is not part of the main assembly scenario.'
    }
  },
  gpu: {
    ru: {
      title: 'Видеокарта', label: 'Видеокарта', tag: 'Графика и вычисления',
      description: 'Выводит изображение на монитор и ускоряет параллельные вычисления. Устанавливается в слот PCIe ×16 и фиксируется защёлкой.',
      facts: ['Слот PCIe ×16', 'Два вентилятора', 'Дополнительное питание'],
      hint: 'Найдите видеокарту на столе и установите её в слот PCIe ×16.'
    },
    en: {
      title: 'GPU', label: 'GPU', tag: 'Graphics and computing',
      description: 'Outputs an image to the monitor and accelerates parallel computations. It is installed in the PCIe ×16 slot and secured by a latch.',
      facts: ['PCIe ×16 slot', 'Two fans', 'Additional power connector'],
      hint: 'Find the GPU on the workbench and install it into the PCIe ×16 slot.'
    }
  },
  psu: {
    ru: {
      title: 'Блок питания', label: 'Блок питания', tag: 'Электропитание',
      description: 'Преобразует переменный ток из сети в постоянное напряжение для материнской платы и устройств. Устанавливается в нижнюю часть корпуса.',
      facts: ['Кабели питания', 'Вентилятор охлаждения', 'Наклейка с мощностью'],
      hint: 'Найдите блок питания на столе и установите его в нижнюю часть корпуса.'
    },
    en: {
      title: 'PSU', label: 'PSU', tag: 'Power supply',
      description: 'Converts AC mains power into DC voltages for the motherboard and devices. It is installed in the lower part of the case.',
      facts: ['Power cables', 'Cooling fan', 'Power rating label'],
      hint: 'Find the PSU on the workbench and install it into the lower part of the case.'
    }
  },
  case: {
    ru: {
      title: 'Корпус', label: 'Корпус', tag: 'Защита и компоновка',
      description: 'Металлический каркас со стеклянной боковой панелью. Удерживает компоненты, защищает их и обеспечивает продув воздуха.',
      facts: ['Стойки и панели', 'Прозрачная боковая стенка', 'Крепления для компонентов'],
      hint: 'Корпус остаётся на заднем плане: он не переносится на стол.'
    },
    en: {
      title: 'Case', label: 'Case', tag: 'Protection and layout',
      description: 'A metal frame with a glass side panel. It holds and protects the components and provides a path for airflow.',
      facts: ['Posts and panels', 'Transparent side panel', 'Component mounts'],
      hint: 'The case stays in the background; it is not moved to the workbench.'
    }
  }
};

export const ORDER = ['psu', 'board', 'cpu', 'cooler', 'ram', 'gpu', 'ssd'];
export const REMOVABLE = ['psu', 'board', 'cpu', 'cooler', 'ram', 'gpu', 'ssd', 'hdd'];
export const QUIZ_TARGETS = ['cpu', 'gpu', 'ram', 'ssd', 'cooler'];

export const SUBSYSTEMS = [
  { id: 'power', parts: ['psu', 'board'], color: 0xfbbf24 },
  { id: 'compute', parts: ['cpu', 'gpu'], color: 0x60a5fa },
  { id: 'storage', parts: ['ssd', 'hdd'], color: 0xa78bfa },
  { id: 'cooling', parts: ['cooler'], color: 0x2dd4bf }
];
