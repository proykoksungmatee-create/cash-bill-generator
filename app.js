(function () {
  const STORAGE_KEY = 'cash_bill_seller_v1';

  const LABELS = {
    th: {
      cash_bill_title: 'บิลเงินสด',
      receipt_title: 'ใบเสร็จรับเงิน',
      docNo: 'เลขที่:',
      docDate: 'วันที่:',
      buyer: 'ลูกค้า / ผู้ซื้อ',
      payment: 'การชำระเงิน',
      thNo: 'ลำดับ',
      thDesc: 'รายการ',
      thQty: 'จำนวน',
      thUnit: 'หน่วย',
      thPrice: 'ราคา/หน่วย',
      thAmount: 'จำนวนเงิน (บาท)',
      bahtText: 'จำนวนเงิน (ตัวอักษร)',
      note: 'หมายเหตุ:',
      subtotal: 'รวมเป็นเงิน',
      discount: 'ส่วนลด',
      grandTotal: 'ยอดรวมสุทธิ',
      sigBuyer: 'ผู้ซื้อ / ผู้จ่ายเงิน',
      sigReceiver: 'ผู้รับเงิน / ผู้ออกเอกสาร',
      payMethods: { cash: 'เงินสด', transfer: 'โอนเงิน', cheque: 'เช็ค', card: 'บัตรเครดิต/เดบิต' }
    },
    bilingual: {
      cash_bill_title: 'บิลเงินสด / CASH BILL',
      receipt_title: 'ใบเสร็จรับเงิน / RECEIPT',
      docNo: 'เลขที่ / No.:',
      docDate: 'วันที่ / Date:',
      buyer: 'ลูกค้า / Customer',
      payment: 'การชำระเงิน / Payment',
      thNo: 'ลำดับ / No.',
      thDesc: 'รายการ / Description',
      thQty: 'จำนวน / Qty',
      thUnit: 'หน่วย / Unit',
      thPrice: 'ราคา/หน่วย / Price',
      thAmount: 'จำนวนเงิน / Amount',
      bahtText: 'จำนวนเงิน (ตัวอักษร) / Amount in Words',
      note: 'หมายเหตุ / Note:',
      subtotal: 'รวมเป็นเงิน / Subtotal',
      discount: 'ส่วนลด / Discount',
      grandTotal: 'ยอดรวมสุทธิ / Grand Total',
      sigBuyer: 'ผู้ซื้อ / Buyer',
      sigReceiver: 'ผู้รับเงิน / Receiver',
      payMethods: { cash: 'เงินสด / Cash', transfer: 'โอนเงิน / Transfer', cheque: 'เช็ค / Cheque', card: 'บัตรเครดิต / Card' }
    },
    en: {
      cash_bill_title: 'CASH BILL',
      receipt_title: 'RECEIPT',
      docNo: 'Doc No.:',
      docDate: 'Date:',
      buyer: 'Bill To / Customer',
      payment: 'Payment Method',
      thNo: 'No.',
      thDesc: 'Description',
      thQty: 'Qty',
      thUnit: 'Unit',
      thPrice: 'Unit Price',
      thAmount: 'Amount (THB)',
      bahtText: 'Amount in Words',
      note: 'Note:',
      subtotal: 'Subtotal',
      discount: 'Discount',
      grandTotal: 'Grand Total',
      sigBuyer: 'Buyer / Payer',
      sigReceiver: 'Authorized Receiver',
      payMethods: { cash: 'Cash', transfer: 'Bank Transfer', cheque: 'Cheque', card: 'Credit / Debit Card' }
    }
  };

  const todayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const defaultDocNo = () => {
    const d = new Date();
    const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
    return `CB-${ym}-0001`;
  };

  const state = {
    docType: 'cash_bill',
    lang: 'th',
    rememberSeller: true,
    seller: {
      name: 'ร้านสุขใจ การค้า (ตัวอย่าง)',
      address: '123/45 ถนนมิตรภาพ ตำบลในเมือง อำเภอเมือง จังหวัดนครราชสีมา 30000',
      taxId: '0123456789012',
      phone: '081-234-5678',
      branchType: 'hq',
      branchCode: '',
      logo: ''
    },
    buyer: {
      name: 'ลูกค้าทั่วไป',
      address: '',
      taxId: ''
    },
    doc: {
      no: defaultDocNo(),
      date: todayISO(),
      paymentMethod: 'cash',
      paymentBank: '',
      note: '',
      sigReceiver: '',
      sigBuyer: ''
    },
    hasDiscount: false,
    discountValue: 0,
    discountType: 'baht',
    items: [
      { id: 1, name: 'ค่าสินค้า / อุปกรณ์สำนักงาน', qty: 2, unit: 'ชุด', price: 450 },
      { id: 2, name: 'ค่าบริการจัดส่งและติดตั้ง', qty: 1, unit: 'งาน', price: 350 }
    ]
  };

  let nextItemId = 3;

  function toThaiBahtText(num) {
    const n = Number(num);
    if (!Number.isFinite(n) || n <= 0) return 'ศูนย์บาทถ้วน';
    const fixed = n.toFixed(2);
    const [intStr, decStr] = fixed.split('.');
    const digits = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
    const places = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

    function readSection(str) {
      let out = '';
      const len = str.length;
      for (let i = 0; i < len; i++) {
        const d = parseInt(str[i], 10);
        const pos = len - i - 1;
        if (d === 0) continue;
        if (pos === 1 && d === 1) {
          out += 'สิบ';
        } else if (pos === 1 && d === 2) {
          out += 'ยี่สิบ';
        } else if (pos === 0 && d === 1 && len > 1) {
          out += 'เอ็ด';
        } else {
          out += digits[d] + places[pos];
        }
      }
      return out;
    }

    function readInteger(str) {
      if (parseInt(str, 10) === 0) return '';
      if (str.length <= 6) return readSection(str);
      const head = str.slice(0, str.length - 6);
      const tail = str.slice(str.length - 6);
      return readInteger(head) + 'ล้าน' + readSection(tail);
    }

    let result = '';
    const intPart = readInteger(intStr);
    if (intPart) result += intPart + 'บาท';
    if (decStr === '00') {
      result += 'ถ้วน';
    } else {
      result += readSection(decStr) + 'สตางค์';
    }
    return result || 'ศูนย์บาทถ้วน';
  }

  function toEnglishBahtText(num) {
    const n = Number(num);
    if (!Number.isFinite(n) || n <= 0) return 'Zero Baht Only';
    const fixed = n.toFixed(2);
    const [intStr, decStr] = fixed.split('.');
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
      'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const scales = ['', 'Thousand', 'Million', 'Billion'];

    function chunkToWords(numVal) {
      let s = '';
      if (numVal >= 100) {
        s += ones[Math.floor(numVal / 100)] + ' Hundred ';
        numVal %= 100;
      }
      if (numVal >= 20) {
        s += tens[Math.floor(numVal / 10)] + ' ';
        numVal %= 10;
      }
      if (numVal > 0) {
        s += ones[numVal] + ' ';
      }
      return s.trim();
    }

    function intToWords(val) {
      if (val === 0) return 'Zero';
      let words = [];
      let scaleIdx = 0;
      while (val > 0) {
        const chunk = val % 1000;
        if (chunk > 0) {
          const w = chunkToWords(chunk);
          words.unshift(scales[scaleIdx] ? `${w} ${scales[scaleIdx]}` : w);
        }
        val = Math.floor(val / 1000);
        scaleIdx++;
      }
      return words.join(' ');
    }

    const intVal = parseInt(intStr, 10);
    const decVal = parseInt(decStr, 10);
    let res = `${intToWords(intVal)} Baht`;
    if (decVal > 0) {
      res += ` and ${intToWords(decVal)} Satang`;
    } else {
      res += ' Only';
    }
    return res;
  }

  function formatMoney(n) {
    const val = Number.isFinite(n) ? n : 0;
    return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatThaiDate(iso) {
    if (!iso) return '-';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    const [y, m, d] = parts;
    if (state.lang === 'en') {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${parseInt(d, 10)} ${months[parseInt(m, 10) - 1] || m} ${y}`;
    }
    const thMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const beYear = parseInt(y, 10) + 543;
    return `${parseInt(d, 10)} ${thMonths[parseInt(m, 10) - 1] || m} ${beYear}`;
  }

  function showToast(msg) {
    const toast = document.getElementById('toast');
    document.getElementById('toast-msg').textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
  }

  function saveSellerToStorage() {
    try {
      if (state.rememberSeller) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          seller: state.seller,
          lastDocNo: state.doc.no
        }));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      // Ignore storage quota / sandbox restriction errors
    }
  }

  function loadSellerFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.seller) {
        state.seller = { ...state.seller, ...parsed.seller };
      }
    } catch (e) {
      // Ignore parse / sandbox restriction errors
    }
  }

  function computeTotals() {
    const subtotal = state.items.reduce((sum, item) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const price = Math.max(0, Number(item.price) || 0);
      return sum + qty * price;
    }, 0);

    let discountAmt = 0;
    if (state.hasDiscount) {
      const rawDisc = Math.max(0, Number(state.discountValue) || 0);
      if (state.discountType === 'percent') {
        discountAmt = subtotal * (Math.min(100, rawDisc) / 100);
      } else {
        discountAmt = Math.min(subtotal, rawDisc);
      }
    }
    const grandTotal = Math.max(0, subtotal - discountAmt);
    return { subtotal, discountAmt, grandTotal };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderItemsForm() {
    const container = document.getElementById('items-list');
    container.innerHTML = '';

    state.items.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2';
      const lineTotal = (Math.max(0, Number(item.qty) || 0)) * (Math.max(0, Number(item.price) || 0));

      row.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-slate-500">รายการที่ ${index + 1}</span>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-blue-700">${formatMoney(lineTotal)} ฿</span>
            <button type="button" data-remove-id="${item.id}" class="btn-remove-item p-1 text-slate-400 hover:text-rose-600 rounded transition-colors" title="ลบรายการ">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
        <input type="text" data-field="name" data-id="${item.id}" value="${escapeHtml(item.name)}" placeholder="ชื่อสินค้าหรือบริการ" class="item-input w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="block text-[11px] text-slate-500 mb-0.5">จำนวน</label>
            <input type="number" min="0" step="any" data-field="qty" data-id="${item.id}" value="${item.qty}" class="item-input w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-500 mb-0.5">หน่วย</label>
            <input type="text" data-field="unit" data-id="${item.id}" value="${escapeHtml(item.unit)}" placeholder="ชิ้น/งาน" class="item-input w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label class="block text-[11px] text-slate-500 mb-0.5">ราคา/หน่วย</label>
            <input type="number" min="0" step="0.01" data-field="price" data-id="${item.id}" value="${item.price}" class="item-input w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>
      `;
      container.appendChild(row);
    });

    if (window.lucide) {
      lucide.createIcons();
    }
  }

  function renderPreview() {
    const L = LABELS[state.lang];
    const { subtotal, discountAmt, grandTotal } = computeTotals();
    const bahtWords = state.lang === 'en' ? toEnglishBahtText(grandTotal) : toThaiBahtText(grandTotal);

    document.getElementById('form-subtotal').textContent = `${formatMoney(subtotal)} บาท`;
    document.getElementById('form-grand-total').textContent = `${formatMoney(grandTotal)} บาท`;
    document.getElementById('form-baht-text').textContent = bahtWords;

    const prevLogo = document.getElementById('prev-logo');
    const thumbBox = document.getElementById('logo-thumb-box');
    const btnRemoveLogo = document.getElementById('btn-remove-logo');
    if (state.seller.logo) {
      prevLogo.src = state.seller.logo;
      prevLogo.classList.remove('hidden');
      thumbBox.innerHTML = `<img src="${state.seller.logo}" alt="Logo" class="w-full h-full object-contain" />`;
      btnRemoveLogo.classList.remove('hidden');
    } else {
      prevLogo.classList.add('hidden');
      prevLogo.src = '';
      thumbBox.innerHTML = `<i data-lucide="image" class="w-5 h-5 text-slate-400"></i>`;
      btnRemoveLogo.classList.add('hidden');
    }

    document.getElementById('prev-seller-name').textContent = state.seller.name.trim() || 'ชื่อร้าน / ชื่อบริษัท';
    const branchEl = document.getElementById('prev-seller-branch');
    if (state.seller.branchType === 'hq') {
      branchEl.textContent = state.lang === 'en' ? '(Head Office)' : '(สำนักงานใหญ่)';
      branchEl.classList.remove('hidden');
    } else if (state.seller.branchType === 'branch' && state.seller.branchCode.trim()) {
      branchEl.textContent = state.lang === 'en'
        ? `(Branch: ${state.seller.branchCode.trim()})`
        : `(สาขาที่ ${state.seller.branchCode.trim()})`;
      branchEl.classList.remove('hidden');
    } else {
      branchEl.classList.add('hidden');
    }

    document.getElementById('prev-seller-address').textContent = state.seller.address.trim() || '-';

    const taxEl = document.getElementById('prev-seller-taxid');
    if (state.seller.taxId.trim()) {
      taxEl.textContent = (state.lang === 'en' ? 'Tax ID: ' : 'เลขประจำตัวผู้เสียภาษี: ') + state.seller.taxId.trim();
      taxEl.classList.remove('hidden');
    } else {
      taxEl.classList.add('hidden');
    }

    const phoneEl = document.getElementById('prev-seller-phone');
    if (state.seller.phone.trim()) {
      phoneEl.textContent = (state.lang === 'en' ? 'Tel: ' : 'โทร: ') + state.seller.phone.trim();
      phoneEl.classList.remove('hidden');
    } else {
      phoneEl.classList.add('hidden');
    }

    document.getElementById('prev-doc-title').textContent =
      state.docType === 'cash_bill' ? L.cash_bill_title : L.receipt_title;
    document.getElementById('lbl-doc-no').textContent = L.docNo;
    document.getElementById('lbl-doc-date').textContent = L.docDate;
    document.getElementById('prev-doc-no').textContent = state.doc.no.trim() || '-';
    document.getElementById('prev-doc-date').textContent = formatThaiDate(state.doc.date);

    document.getElementById('lbl-buyer').textContent = L.buyer;
    document.getElementById('prev-buyer-name').textContent = state.buyer.name.trim() || '-';
    const bAddrEl = document.getElementById('prev-buyer-address');
    if (state.buyer.address.trim()) {
      bAddrEl.textContent = state.buyer.address.trim();
      bAddrEl.classList.remove('hidden');
    } else {
      bAddrEl.classList.add('hidden');
    }
    const bTaxEl = document.getElementById('prev-buyer-taxid');
    if (state.buyer.taxId.trim()) {
      bTaxEl.textContent = (state.lang === 'en' ? 'Tax ID: ' : 'เลขประจำตัวผู้เสียภาษี: ') + state.buyer.taxId.trim();
      bTaxEl.classList.remove('hidden');
    } else {
      bTaxEl.classList.add('hidden');
    }

    document.getElementById('lbl-payment').textContent = L.payment;
    document.getElementById('prev-payment-method').textContent = L.payMethods[state.doc.paymentMethod] || L.payMethods.cash;
    const pBankEl = document.getElementById('prev-payment-bank');
    if ((state.doc.paymentMethod === 'transfer' || state.doc.paymentMethod === 'cheque') && state.doc.paymentBank.trim()) {
      pBankEl.textContent = state.doc.paymentBank.trim();
      pBankEl.classList.remove('hidden');
    } else {
      pBankEl.classList.add('hidden');
    }

    document.getElementById('th-no').textContent = L.thNo;
    document.getElementById('th-desc').textContent = L.thDesc;
    document.getElementById('th-qty').textContent = L.thQty;
    document.getElementById('th-unit').textContent = L.thUnit;
    document.getElementById('th-price').textContent = L.thPrice;
    document.getElementById('th-amount').textContent = L.thAmount;

    const tbody = document.getElementById('prev-items-body');
    tbody.innerHTML = '';
    if (state.items.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400 border border-slate-300">ยังไม่มีรายการสินค้า</td></tr>`;
    } else {
      state.items.forEach((item, idx) => {
        const qty = Math.max(0, Number(item.qty) || 0);
        const price = Math.max(0, Number(item.price) || 0);
        const lineTotal = qty * price;
        const tr = document.createElement('tr');
        tr.className = idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white';
        tr.innerHTML = `
          <td class="py-2 px-2.5 text-center border border-slate-300">${idx + 1}</td>
          <td class="py-2 px-2.5 text-left border border-slate-300 font-medium text-slate-900">${escapeHtml(item.name) || '-'}</td>
          <td class="py-2 px-2.5 text-right border border-slate-300">${qty}</td>
          <td class="py-2 px-2.5 text-center border border-slate-300">${escapeHtml(item.unit) || '-'}</td>
          <td class="py-2 px-2.5 text-right border border-slate-300">${formatMoney(price)}</td>
          <td class="py-2 px-2.5 text-right border border-slate-300 font-semibold text-slate-900">${formatMoney(lineTotal)}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    document.getElementById('lbl-bahttext').textContent = L.bahtText;
    document.getElementById('prev-baht-text').textContent = bahtWords;
    document.getElementById('lbl-subtotal').textContent = L.subtotal;
    document.getElementById('prev-subtotal').textContent = formatMoney(subtotal);
    document.getElementById('lbl-grandtotal').textContent = L.grandTotal;
    document.getElementById('prev-grand-total').textContent = formatMoney(grandTotal);

    const discRow = document.getElementById('prev-discount-row');
    if (state.hasDiscount && discountAmt > 0) {
      document.getElementById('lbl-discount').textContent =
        state.discountType === 'percent' ? `${L.discount} (${state.discountValue}%)` : L.discount;
      document.getElementById('prev-discount').textContent = `-${formatMoney(discountAmt)}`;
      discRow.classList.remove('hidden');
    } else {
      discRow.classList.add('hidden');
    }

    const noteBox = document.getElementById('prev-note-box');
    if (state.doc.note.trim()) {
      document.getElementById('lbl-note').textContent = L.note + ' ';
      document.getElementById('prev-note').textContent = state.doc.note.trim();
      noteBox.classList.remove('hidden');
    } else {
      noteBox.classList.add('hidden');
    }

    document.getElementById('lbl-sig-buyer').textContent = L.sigBuyer;
    document.getElementById('lbl-sig-receiver').textContent = L.sigReceiver;
    document.getElementById('prev-sig-buyer').textContent =
      state.doc.sigBuyer.trim() ? `( ${state.doc.sigBuyer.trim()} )` : '( ................................................ )';
    document.getElementById('prev-sig-receiver').textContent =
      state.doc.sigReceiver.trim() ? `( ${state.doc.sigReceiver.trim()} )` : '( ................................................ )';

    if (window.lucide) {
      lucide.createIcons();
    }
  }

  function syncInputsFromState() {
    document.getElementById('remember-seller').checked = state.rememberSeller;
    document.getElementById('seller-name').value = state.seller.name;
    document.getElementById('seller-address').value = state.seller.address;
    document.getElementById('seller-taxid').value = state.seller.taxId;
    document.getElementById('seller-phone').value = state.seller.phone;
    document.getElementById('seller-branch-type').value = state.seller.branchType;
    document.getElementById('seller-branch-code').value = state.seller.branchCode;
    document.getElementById('branch-code-wrap').classList.toggle('hidden', state.seller.branchType !== 'branch');

    document.getElementById('buyer-name').value = state.buyer.name;
    document.getElementById('buyer-address').value = state.buyer.address;
    document.getElementById('buyer-taxid').value = state.buyer.taxId;

    document.getElementById('doc-no').value = state.doc.no;
    document.getElementById('doc-date').value = state.doc.date;
    document.getElementById('payment-method').value = state.doc.paymentMethod;
    document.getElementById('payment-bank').value = state.doc.paymentBank;
    document.getElementById('bank-wrap').classList.toggle(
      'hidden',
      state.doc.paymentMethod !== 'transfer' && state.doc.paymentMethod !== 'cheque'
    );

    document.getElementById('has-discount').checked = state.hasDiscount;
    document.getElementById('discount-controls').classList.toggle('hidden', !state.hasDiscount);
    document.getElementById('discount-value').value = state.discountValue;
    document.getElementById('discount-type').value = state.discountType;

    document.getElementById('doc-note').value = state.doc.note;
    document.getElementById('sig-receiver').value = state.doc.sigReceiver;
    document.getElementById('sig-buyer').value = state.doc.sigBuyer;

    renderItemsForm();
    renderPreview();
  }

  function bindEvents() {
    document.querySelectorAll('.doc-type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.docType = btn.dataset.docType;
        document.querySelectorAll('.doc-type-btn').forEach(b => {
          const active = b.dataset.docType === state.docType;
          b.className = active
            ? 'doc-type-btn px-3 py-1.5 text-sm font-semibold rounded-md bg-white text-blue-600 shadow-sm transition-all'
            : 'doc-type-btn px-3 py-1.5 text-sm font-medium rounded-md text-slate-600 hover:text-slate-900 transition-all';
        });
        renderPreview();
      });
    });

    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        document.querySelectorAll('.lang-btn').forEach(b => {
          const active = b.dataset.lang === state.lang;
          b.className = active
            ? 'lang-btn px-2.5 py-1.5 text-xs font-semibold rounded-md bg-white text-blue-600 shadow-sm transition-all'
            : 'lang-btn px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-600 hover:text-slate-900 transition-all';
        });
        renderPreview();
      });
    });

    const sellerBindings = [
      ['seller-name', 'name'],
      ['seller-address', 'address'],
      ['seller-taxid', 'taxId'],
      ['seller-phone', 'phone'],
      ['seller-branch-code', 'branchCode']
    ];
    sellerBindings.forEach(([id, key]) => {
      document.getElementById(id).addEventListener('input', (e) => {
        state.seller[key] = e.target.value;
        saveSellerToStorage();
        renderPreview();
      });
    });

    document.getElementById('seller-branch-type').addEventListener('change', (e) => {
      state.seller.branchType = e.target.value;
      document.getElementById('branch-code-wrap').classList.toggle('hidden', state.seller.branchType !== 'branch');
      saveSellerToStorage();
      renderPreview();
    });

    document.getElementById('remember-seller').addEventListener('change', (e) => {
      state.rememberSeller = e.target.checked;
      saveSellerToStorage();
      showToast(state.rememberSeller ? 'เปิดการจำข้อมูลร้านในเครื่องแล้ว' : 'ยกเลิกการจำข้อมูลร้านในเครื่อง');
    });

    document.getElementById('seller-logo-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 1024 * 1024) {
        showToast('ไฟล์โลโก้ใหญ่เกิน 1MB กรุณาเลือกไฟล์ที่เล็กลง');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        state.seller.logo = ev.target.result;
        saveSellerToStorage();
        renderPreview();
        showToast('อัปโหลดโลโก้เรียบร้อย');
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('btn-remove-logo').addEventListener('click', () => {
      state.seller.logo = '';
      document.getElementById('seller-logo-input').value = '';
      saveSellerToStorage();
      renderPreview();
    });

    document.getElementById('buyer-name').addEventListener('input', (e) => { state.buyer.name = e.target.value; renderPreview(); });
    document.getElementById('buyer-address').addEventListener('input', (e) => { state.buyer.address = e.target.value; renderPreview(); });
    document.getElementById('buyer-taxid').addEventListener('input', (e) => { state.buyer.taxId = e.target.value; renderPreview(); });

    document.getElementById('doc-no').addEventListener('input', (e) => { state.doc.no = e.target.value; renderPreview(); });
    document.getElementById('doc-date').addEventListener('input', (e) => { state.doc.date = e.target.value; renderPreview(); });
    document.getElementById('payment-method').addEventListener('change', (e) => {
      state.doc.paymentMethod = e.target.value;
      document.getElementById('bank-wrap').classList.toggle(
        'hidden',
        state.doc.paymentMethod !== 'transfer' && state.doc.paymentMethod !== 'cheque'
      );
      renderPreview();
    });
    document.getElementById('payment-bank').addEventListener('input', (e) => { state.doc.paymentBank = e.target.value; renderPreview(); });
    document.getElementById('doc-note').addEventListener('input', (e) => { state.doc.note = e.target.value; renderPreview(); });
    document.getElementById('sig-receiver').addEventListener('input', (e) => { state.doc.sigReceiver = e.target.value; renderPreview(); });
    document.getElementById('sig-buyer').addEventListener('input', (e) => { state.doc.sigBuyer = e.target.value; renderPreview(); });

    document.getElementById('btn-next-docno').addEventListener('click', () => {
      const cur = state.doc.no.trim();
      const match = cur.match(/^(.*?)(\d+)$/);
      if (match) {
        const prefix = match[1];
        const numStr = match[2];
        const nextNum = String(parseInt(numStr, 10) + 1).padStart(numStr.length, '0');
        state.doc.no = prefix + nextNum;
      } else {
        state.doc.no = defaultDocNo();
      }
      document.getElementById('doc-no').value = state.doc.no;
      renderPreview();
      showToast(`รันเลขที่บิลเป็น ${state.doc.no}`);
    });

    document.getElementById('has-discount').addEventListener('change', (e) => {
      state.hasDiscount = e.target.checked;
      document.getElementById('discount-controls').classList.toggle('hidden', !state.hasDiscount);
      renderPreview();
    });
    document.getElementById('discount-value').addEventListener('input', (e) => {
      state.discountValue = parseFloat(e.target.value) || 0;
      renderPreview();
    });
    document.getElementById('discount-type').addEventListener('change', (e) => {
      state.discountType = e.target.value;
      renderPreview();
    });

    document.getElementById('btn-add-item').addEventListener('click', () => {
      state.items.push({ id: nextItemId++, name: '', qty: 1, unit: 'ชิ้น', price: 0 });
      renderItemsForm();
      renderPreview();
    });

    const itemsList = document.getElementById('items-list');
    itemsList.addEventListener('input', (e) => {
      const target = e.target;
      if (!target.classList.contains('item-input')) return;
      const id = parseInt(target.dataset.id, 10);
      const field = target.dataset.field;
      const item = state.items.find(it => it.id === id);
      if (!item) return;
      if (field === 'qty' || field === 'price') {
        item[field] = parseFloat(target.value) || 0;
      } else {
        item[field] = target.value;
      }
      const row = target.closest('.p-3');
      if (row) {
        const badge = row.querySelector('.text-blue-700');
        if (badge) {
          const total = (Math.max(0, Number(item.qty) || 0)) * (Math.max(0, Number(item.price) || 0));
          badge.textContent = `${formatMoney(total)} ฿`;
        }
      }
      renderPreview();
    });

    itemsList.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-remove-item');
      if (!btn) return;
      const id = parseInt(btn.dataset.removeId, 10);
      state.items = state.items.filter(it => it.id !== id);
      renderItemsForm();
      renderPreview();
    });

    document.getElementById('btn-sample').addEventListener('click', () => {
      state.buyer = {
        name: 'บริษัท ตัวอย่างธุรกิจ จำกัด',
        address: '99 อาคารสาทร ซอย 5 แขวงทุ่งมหาเมฆ เขตสาทร กรุงเทพฯ 10120',
        taxId: '0105559001234'
      };
      state.doc.paymentMethod = 'transfer';
      state.doc.paymentBank = 'ธนาคารกสิกรไทย 012-3-45678-9';
      state.doc.note = 'รับประกันสินค้า 7 วัน กรุณาเก็บเอกสารไว้เป็นหลักฐาน';
      state.items = [
        { id: nextItemId++, name: 'กระดาษถ่ายเอกสาร A4 80 แกรม', qty: 5, unit: 'รีม', price: 115 },
        { id: nextItemId++, name: 'หมึกพิมพ์เลเซอร์สีดำ', qty: 2, unit: 'กล่อง', price: 890 },
        { id: nextItemId++, name: 'แฟ้มเอกสารสันกว้าง 3 นิ้ว', qty: 10, unit: 'เล่ม', price: 45 }
      ];
      state.hasDiscount = true;
      state.discountValue = 50;
      state.discountType = 'baht';
      syncInputsFromState();
      showToast('โหลดข้อมูลตัวอย่างแล้ว');
    });

    const clearModal = document.getElementById('clear-modal');
    document.getElementById('btn-clear-modal').addEventListener('click', () => clearModal.classList.remove('hidden'));
    document.getElementById('btn-cancel-clear').addEventListener('click', () => clearModal.classList.add('hidden'));
    document.getElementById('btn-confirm-clear').addEventListener('click', () => {
      state.buyer = { name: '', address: '', taxId: '' };
      state.doc.no = defaultDocNo();
      state.doc.date = todayISO();
      state.doc.paymentMethod = 'cash';
      state.doc.paymentBank = '';
      state.doc.note = '';
      state.doc.sigReceiver = '';
      state.doc.sigBuyer = '';
      state.hasDiscount = false;
      state.discountValue = 0;
      state.items = [{ id: nextItemId++, name: '', qty: 1, unit: 'ชิ้น', price: 0 }];
      clearModal.classList.add('hidden');
      syncInputsFromState();
      showToast('ล้างข้อมูลบิลเรียบร้อย');
    });

    function generateCleanA4PrintOrPdf(mode) {
      const docEl = document.getElementById('a4-document');
      const docTitle = `${(state.doc.no || 'cash-bill').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      const prevTitle = document.title;
      document.title = docTitle;

      // Create an isolated A4 print iframe so layout is 100% true A4 (210mm x 297mm) with native Thai vector font rendering
      let iframe = document.getElementById('a4-print-frame');
      if (iframe) iframe.remove();

      iframe = document.createElement('iframe');
      iframe.id = 'a4-print-frame';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '210mm';
      iframe.style.height = '297mm';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.style.zIndex = '-1';
      document.body.appendChild(iframe);

      const frameDoc = iframe.contentWindow.document;
      frameDoc.open();
      frameDoc.write(`<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <title>${docTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com/3.4.17"><\/script>
  <style>
    @page {
      size: A4 portrait;
      margin: 0mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 210mm;
      height: 297mm;
      background: #ffffff;
      font-family: 'Sarabun', 'Inter', sans-serif;
      color: #111827;
    }
    .a4-sheet {
      width: 210mm;
      height: 297mm;
      padding: 14mm 15mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #ffffff;
    }
  </style>
</head>
<body>
  <div class="a4-sheet">${docEl.innerHTML}</div>
</body>
</html>`);
      frameDoc.close();

      if (mode === 'pdf') {
        showToast('เลือก "Save as PDF / บันทึกเป็น PDF" ในหน้าต่างพิมพ์ เพื่อได้ไฟล์ A4 คมชัด 100%');
      }

      iframe.onload = async () => {
        try {
          if (iframe.contentWindow.document.fonts && iframe.contentWindow.document.fonts.ready) {
            await iframe.contentWindow.document.fonts.ready;
          }
        } catch (e) {}
        setTimeout(() => {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
          setTimeout(() => {
            document.title = prevTitle;
          }, 1000);
        }, 350);
      };
    }

    document.getElementById('btn-print').addEventListener('click', () => {
      generateCleanA4PrintOrPdf('print');
    });

    document.getElementById('btn-pdf').addEventListener('click', () => {
      generateCleanA4PrintOrPdf('pdf');
    });

    const tabEdit = document.getElementById('tab-edit');
    const tabPreview = document.getElementById('tab-preview');
    const panelForm = document.getElementById('panel-form');
    const panelPreview = document.getElementById('panel-preview');

    tabEdit.addEventListener('click', () => {
      panelForm.classList.remove('hidden');
      panelPreview.classList.add('hidden');
      tabEdit.className = 'flex-1 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white shadow-sm transition-colors';
      tabPreview.className = 'flex-1 py-2 text-sm font-semibold rounded-lg bg-white text-slate-700 border border-slate-300 transition-colors';
    });

    tabPreview.addEventListener('click', () => {
      panelForm.classList.add('hidden');
      panelPreview.classList.remove('hidden');
      tabPreview.className = 'flex-1 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white shadow-sm transition-colors';
      tabEdit.className = 'flex-1 py-2 text-sm font-semibold rounded-lg bg-white text-slate-700 border border-slate-300 transition-colors';
    });
  }

  loadSellerFromStorage();
  bindEvents();
  syncInputsFromState();
})();
