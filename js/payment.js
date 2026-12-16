/* -------------------------------------------------------------------------- */
/*  Оплата услуг: расчёт суммы, встроенный виджет ЮKassa, запрос счёта        */
/* -------------------------------------------------------------------------- */

(function initPaymentPage() {
    'use strict';

    const form = document.getElementById('paymentForm');
    if (!form) return;

    const serviceSelect = document.getElementById('paymentService');
    const amountDisplay = document.getElementById('paymentAmountDisplay');
    const unitDisplay = document.getElementById('paymentUnit');
    const statusElement = document.getElementById('paymentStatus');
    const widgetContainer = document.getElementById('paymentWidget');
    const submitButton = document.getElementById('paymentSubmit');
    const invoiceButton = document.getElementById('invoiceRequestBtn');
    const consentCheckbox = document.getElementById('paymentConsent');

    let widgetInstance = null;

    const formatPrice = (value) => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;

    function setStatus(text, type = '') {
        if (!statusElement) return;

        statusElement.textContent = text;
        statusElement.classList.remove('is-error', 'is-success');
        if (type) statusElement.classList.add(type);
    }

    function updateSummary() {
        const option = serviceSelect?.selectedOptions?.[0];
        if (!option) return;

        const price = Number(option.dataset.price || 0);
        if (amountDisplay) amountDisplay.textContent = formatPrice(price);
        if (unitDisplay) unitDisplay.textContent = option.dataset.unit || '';
    }

    function applyPresetService() {
        if (!serviceSelect) return;

        const requested = new URLSearchParams(window.location.search).get('service');
        if (!requested) return;

        const hasOption = Array.from(serviceSelect.options).some((option) => option.value === requested);
        if (hasOption) serviceSelect.value = requested;
    }

    function validateForm() {
        const name = form.querySelector('#paymentName')?.value.trim() || '';
        const email = form.querySelector('#paymentEmail')?.value.trim() || '';
        const emailPattern = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;

        if (!serviceSelect || !serviceSelect.value) {
            setStatus('Выберите услугу для оплаты.', 'is-error');
            serviceSelect?.focus();
            return null;
        }

        if (name.length < 2) {
            setStatus('Укажите имя — хотя бы 2 символа.', 'is-error');
            form.querySelector('#paymentName')?.focus();
            return null;
        }

        if (!emailPattern.test(email)) {
            setStatus('Введите корректный e-mail для чека и подтверждения.', 'is-error');
            form.querySelector('#paymentEmail')?.focus();
            return null;
        }

        if (!consentCheckbox?.checked) {
            setStatus('Дайте согласие на обработку данных и подтвердите условия оферты.', 'is-error');
            consentCheckbox?.focus();
            return null;
        }

        return {
            action: 'payment',
            service: serviceSelect.value,
            name,
            email,
            phone: form.querySelector('#paymentPhone')?.value.trim() || '',
            comment: form.querySelector('#paymentComment')?.value.trim() || '',
            consent: 'yes'
        };
    }

    function setLoading(isLoading, activeButton = 'payment') {
        if (submitButton) {
            submitButton.disabled = isLoading;
            if (activeButton === 'payment') {
                submitButton.innerHTML = isLoading
                    ? 'Создаём платёж... <i class="fas fa-spinner fa-pulse" aria-hidden="true"></i>'
                    : 'Оплатить на сайте <i class="fas fa-lock" aria-hidden="true"></i>';
            }
        }

        if (invoiceButton) {
            invoiceButton.disabled = isLoading;
            if (activeButton === 'invoice') {
                invoiceButton.innerHTML = isLoading
                    ? 'Отправляем... <i class="fas fa-spinner fa-pulse" aria-hidden="true"></i>'
                    : 'Запросить счёт <i class="fas fa-file-invoice" aria-hidden="true"></i>';
            }
        }
    }

    function resetWidget() {
        if (widgetInstance && typeof widgetInstance.destroy === 'function') {
            try {
                widgetInstance.destroy();
            } catch (error) {
                /* виджет уже удалён */
            }
        }
        widgetInstance = null;

        if (widgetContainer) {
            widgetContainer.innerHTML = '';
            widgetContainer.classList.remove('is-active');
        }
    }

    function renderWidget(confirmationToken, returnUrl) {
        if (typeof window.YooMoneyCheckoutWidget !== 'function') {
            setStatus('Платёжный виджет не загрузился. Проверьте соединение или запросите счёт — мы подготовим его и пришлём на e-mail.', 'is-error');
            return;
        }

        try {
            resetWidget();

            widgetInstance = new window.YooMoneyCheckoutWidget({
                confirmation_token: confirmationToken,
                return_url: returnUrl || `${window.location.origin}${window.location.pathname}`,
                customization: {
                    colors: {
                        control_primary: '#7892e7',
                        control_primary_content: '#0A0F1A',
                        control_secondary: '#4d7cff',
                        background: '#0f1728',
                        text: '#e6f1ff',
                        border: '#2a3a5c'
                    }
                },
                error_callback: (error) => {
                    console.error('Ошибка платёжного виджета:', error);
                    setStatus('Не удалось открыть платёжный виджет. Попробуйте ещё раз или запросите счёт.', 'is-error');
                }
            });

            widgetContainer?.classList.add('is-active');
            widgetInstance.render('paymentWidget');
            setStatus('Платёж создан. Введите данные карты в окне оплаты ниже.', 'is-success');
        } catch (error) {
            console.error('Ошибка инициализации виджета:', error);
            setStatus('Не удалось открыть платёжный виджет. Попробуйте ещё раз или запросите счёт.', 'is-error');
        }
    }

    async function sendRequest(payload, activeButton) {
        setLoading(true, activeButton);
        setStatus(activeButton === 'payment' ? 'Создаём платёж...' : 'Отправляем заявку на счёт...');

        try {
            const response = await fetch('pay.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
                },
                body: new URLSearchParams(payload).toString()
            });

            const data = await response.json().catch(() => null);

            if (!response.ok || !data) {
                throw new Error('Некорректный ответ сервера');
            }

            return data;
        } catch (error) {
            console.error('Ошибка запроса оплаты:', error);
            return {
                success: false,
                message: 'Сервер оплаты временно недоступен. Попробуйте позже, запросите счёт или свяжитесь с нами по телефону +7 (3902) 248-158.'
            };
        } finally {
            setLoading(false, activeButton);
        }
    }

    if (serviceSelect) {
        serviceSelect.addEventListener('change', () => {
            resetWidget();
            setStatus('');
            updateSummary();
        });
    }

    applyPresetService();
    updateSummary();

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const payload = validateForm();
        if (!payload) return;

        setStatus('Создаём платёж...');
        resetWidget();

        const data = await sendRequest(payload, 'payment');

        if (data.success && data.confirmation_token) {
            renderWidget(data.confirmation_token, data.return_url);
            return;
        }

        if (data.code === 'not_configured') {
            setStatus(data.message || 'Онлайн-оплата картой временно недоступна. Запросите счёт или оплатите по реквизитам на этой странице.', 'is-error');
            return;
        }

        setStatus(data.message || 'Не удалось создать платёж. Попробуйте ещё раз или запросите счёт.', 'is-error');
    });

    if (invoiceButton) {
        invoiceButton.addEventListener('click', async () => {
            const payload = validateForm();
            if (!payload) return;

            payload.action = 'invoice';
            setStatus('Отправляем заявку на счёт...');

            const data = await sendRequest(payload, 'invoice');

            if (data.success) {
                setStatus(data.message || 'Заявка на счёт отправлена. Мы пришлём счёт на указанный e-mail.', 'is-success');
            } else {
                setStatus(data.message || 'Не удалось отправить заявку. Напишите нам на hello@ooocr.ru или позвоните по телефону +7 (3902) 248-158.', 'is-error');
            }
        });
    }
})();
