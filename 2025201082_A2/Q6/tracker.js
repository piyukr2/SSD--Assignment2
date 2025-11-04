class UserInteractionTracker {
    constructor(options = {}) {
        this.options = {
            trackClicks: true,
            trackPageViews: true,
            trackCSSInteractions: true,
            trackFormSubmissions: true,
            trackScroll: false,
            sessionId: this.generateSessionId(),
            ...options
        };
        
        this.data = {
            sessionId: this.options.sessionId,
            pageViews: [],
            clicks: [],
            cssInteractions: [],
            formSubmissions: [],
            scrollEvents: []
        };
        
        this.init();
    }

    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    init() {
        if (this.options.trackClicks) {
            this.setupClickTracking();
        }
        
        if (this.options.trackPageViews) {
            this.setupPageViewTracking();
        }
        
        if (this.options.trackCSSInteractions) {
            this.setupCSSTracking();
        }
        
        if (this.options.trackFormSubmissions) {
            this.setupFormTracking();
        }
        
        if (this.options.trackScroll) {
            this.setupScrollTracking();
        }
    }

    setupClickTracking() {
        document.addEventListener('click', (event) => {
            const target = event.target;
            const clickData = {
                timestamp: new Date().toISOString(),
                sessionId: this.options.sessionId,
                type: 'click',
                element: {
                    tagName: target.tagName,
                    id: target.id || null,
                    className: target.className || null,
                    innerText: this.truncateText(target.innerText, 100),
                    href: target.href || null,
                    src: target.src || null
                },
                position: {
                    x: event.clientX,
                    y: event.clientY,
                    pageX: event.pageX,
                    pageY: event.pageY
                },
                page: {
                    url: window.location.href,
                    title: document.title
                },
                metadata: {
                    isTrusted: event.isTrusted,
                    timestamp: event.timeStamp
                }
            };
            
            this.data.clicks.push(clickData);
            this.onEventCaptured('click', clickData);
        }, true);
    }

    setupPageViewTracking() {
        this.trackPageView();
        
        window.addEventListener('popstate', () => {
            this.trackPageView();
        });
        
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;
        
        history.pushState = (...args) => {
            originalPushState.apply(history, args);
            this.trackPageView();
        };
        
        history.replaceState = (...args) => {
            originalReplaceState.apply(history, args);
            this.trackPageView();
        };
    }

    trackPageView() {
        const pageViewData = {
            timestamp: new Date().toISOString(),
            sessionId: this.options.sessionId,
            type: 'pageview',
            page: {
                url: window.location.href,
                title: document.title,
                referrer: document.referrer
            },
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight
            },
            userAgent: navigator.userAgent
        };
        
        this.data.pageViews.push(pageViewData);
        this.onEventCaptured('pageview', pageViewData);
    }

    setupCSSTracking() {
        document.addEventListener('focusin', (event) => {
            this.trackCSSInteraction('focus', event.target);
        }, true);
        
        document.addEventListener('mouseenter', (event) => {
            this.trackCSSInteraction('hover', event.target);
        }, true);
        
        document.addEventListener('change', (event) => {
            if (['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) {
                this.trackCSSInteraction('change', event.target);
            }
        }, true);
    }

    trackCSSInteraction(type, target) {
        const cssData = {
            timestamp: new Date().toISOString(),
            sessionId: this.options.sessionId,
            type: `css_${type}`,
            element: {
                tagName: target.tagName,
                id: target.id || null,
                className: target.className || null,
                type: target.type || null,
                name: target.name || null,
                value: target.value || null
            },
            computedStyle: this.getComputedStyles(target),
            page: {
                url: window.location.href,
                title: document.title
            }
        };
        
        this.data.cssInteractions.push(cssData);
        this.onEventCaptured(`css_${type}`, cssData);
    }

    getComputedStyles(element) {
        const computed = window.getComputedStyle(element);
        return {
            backgroundColor: computed.backgroundColor,
            color: computed.color,
            fontSize: computed.fontSize,
            fontWeight: computed.fontWeight,
            border: computed.border,
            display: computed.display,
            visibility: computed.visibility,
            opacity: computed.opacity
        };
    }

    setupFormTracking() {
        document.addEventListener('submit', (event) => {
            const formData = {
                timestamp: new Date().toISOString(),
                sessionId: this.options.sessionId,
                type: 'form_submission',
                form: {
                    id: event.target.id || null,
                    className: event.target.className || null,
                    action: event.target.action || null,
                    method: event.target.method || 'GET'
                },
                fields: this.getFormFields(event.target),
                page: {
                    url: window.location.href,
                    title: document.title
                }
            };
            
            this.data.formSubmissions.push(formData);
            this.onEventCaptured('form_submission', formData);
        }, true);
    }

    getFormFields(form) {
        const fields = {};
        const inputs = form.querySelectorAll('input, select, textarea');
        
        inputs.forEach(input => {
            if (input.name && input.type !== 'password') {
                fields[input.name] = {
                    type: input.type,
                    value: input.value || null
                };
            }
        });
        
        return fields;
    }

    setupScrollTracking() {
        let scrollTimeout;
        window.addEventListener('scroll', () => {
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(() => {
                const scrollData = {
                    timestamp: new Date().toISOString(),
                    sessionId: this.options.sessionId,
                    type: 'scroll',
                    position: {
                        x: window.scrollX,
                        y: window.scrollY
                    },
                    page: {
                        url: window.location.href,
                        title: document.title,
                        height: document.documentElement.scrollHeight
                    }
                };
                
                this.data.scrollEvents.push(scrollData);
                this.onEventCaptured('scroll', scrollData);
            }, 100);
        });
    }

    truncateText(text, maxLength) {
        if (typeof text !== 'string') return null;
        return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
    }

    onEventCaptured(eventType, data) {
        console.log(`Captured ${eventType}:`, data);
    }

    getAllData() {
        return this.data;
    }

    getClicks() {
        return this.data.clicks;
    }

    getPageViews() {
        return this.data.pageViews;
    }

    getCSSInteractions() {
        return this.data.cssInteractions;
    }

    clearData() {
        this.data = {
            sessionId: this.options.sessionId,
            pageViews: [],
            clicks: [],
            cssInteractions: [],
            formSubmissions: [],
            scrollEvents: []
        };
    }

    exportData() {
        return JSON.stringify(this.data, null, 2);
    }

    sendToAnalytics(data) {
        fetch('/api/analytics', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        }).catch(error => {
            console.warn('Failed to send analytics:', error);
        });
    }

    destroy() {
        // Cleanup would go here if needed
    }
}