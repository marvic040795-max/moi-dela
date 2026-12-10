/* Ручной часовой пояс убран (тормозил). Чистим старые настройки, дальше — всегда пояс устройства. */
try { localStorage.removeItem("mytasks_tz"); localStorage.removeItem("mytasks_lntz"); } catch (e) {}
