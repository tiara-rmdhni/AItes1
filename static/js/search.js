document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('plantFilterForm');
    if (!form) return;

    const autoSubmitFields = ['filterCategory', 'filterPrice', 'filterSort'];
    autoSubmitFields.forEach(function (id) {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', function () {
                form.submit();
            });
        }
    });

    const searchInput = document.getElementById('filterSearch');
    if (searchInput) {
        searchInput.addEventListener('search', function () {
            form.submit();
        });
    }
});
