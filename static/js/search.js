document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('plantFilterForm');
    if (!form) return;

    const filterCategory = document.getElementById('filterCategory');
    const filterPrice = document.getElementById('filterPrice');
    const filterSort = document.getElementById('filterSort');

    if (filterCategory) {
        filterCategory.addEventListener('change', function () {
            form.submit();
        });
    }

    if (filterPrice) {
        filterPrice.addEventListener('change', function () {
            if ((filterPrice.value === 'low' || filterPrice.value === 'high') && filterSort) {
                filterSort.value = 'name';
            }
            form.submit();
        });
    }

    if (filterSort) {
        filterSort.addEventListener('change', function () {
            if (filterPrice && (filterPrice.value === 'low' || filterPrice.value === 'high')) {
                filterPrice.value = '';
            }
            form.submit();
        });
    }

    const searchInput = document.getElementById('filterSearch');
    if (searchInput) {
        searchInput.addEventListener('search', function () {
            form.submit();
        });
    }
});
