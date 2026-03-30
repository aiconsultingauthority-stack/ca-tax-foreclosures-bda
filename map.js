// CA Tax Foreclosures - Map JS (Leaflet)
// Real Estate Development Authority Inc.

let map, markers, markerCluster;

document.addEventListener('DOMContentLoaded', function() {
    initMap();
    buildCountyFilters();
    updateFilters();
});

function initMap() {
    map = L.map('map', {
        center: [37.7749, -122.4194],
        zoom: 6,
        zoomControl: true,
        maxBounds: [[32.5, -124.5], [42.0, -114.0]]
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(map);

    markerCluster = L.markerClusterGroup({
        maxClusterRadius: 50,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        iconCreateFunction: function(cluster) {
            var count = cluster.getChildCount();
            var size = count < 10 ? 'small' : count < 30 ? 'medium' : 'large';
            var sizes = { small: 35, medium: 45, large: 55 };
            return L.divIcon({
                html: '<div style="background:rgba(59,130,246,0.85);color:white;border-radius:50%;width:' + sizes[size] + 'px;height:' + sizes[size] + 'px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:' + (size === 'small' ? '12' : '14') + 'px;border:2px solid rgba(255,255,255,0.3);">' + count + '</div>',
                className: 'marker-cluster-custom',
                iconSize: L.point(sizes[size], sizes[size])
            });
        }
    });

    map.addLayer(markerCluster);
}

function buildCountyFilters() {
    const container = document.getElementById('countyFilters');
    CA_COUNTIES.forEach(county => {
        const label = document.createElement('label');
        label.className = 'county-filter';
        label.innerHTML = '<input type="checkbox" checked value="' + county.name + '" onchange="updateFilters()">' +
            '<span class="county-dot" style="background:' + county.color + '"></span>' +
            county.name + ' <span style="opacity:0.5;margin-left:auto;">(' + county.totalListings + ')</span>';
        container.appendChild(label);
    });
}

function getSelectedCounties() {
    return Array.from(document.querySelectorAll('#countyFilters input:checked')).map(cb => cb.value);
}

function updateFilters() {
    const selectedCounties = getSelectedCounties();
    const typeFilter = document.getElementById('typeFilter')?.value || '';
    const priceMin = parseInt(document.getElementById('priceMin')?.value || 0);
    const priceMax = parseInt(document.getElementById('priceMax')?.value || 50000);
    const tier = getMembership();

    document.getElementById('priceMinLabel').textContent = '$' + priceMin.toLocaleString();
    document.getElementById('priceMaxLabel').textContent = '$' + priceMax.toLocaleString();

    markerCluster.clearLayers();

    const filtered = CA_PROPERTIES.filter(p => {
        if (!selectedCounties.includes(p.county)) return false;
        if (typeFilter && p.propertyType !== typeFilter) return false;
        if (p.taxesOwed < priceMin || p.taxesOwed > priceMax) return false;
        return true;
    });

    filtered.forEach(p => {
        const county = CA_COUNTIES.find(c => c.name === p.county);
        const color = county ? county.color : '#3b82f6';

        const icon = L.divIcon({
            html: '<div style="background:' + color + ';width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.5);"></div>',
            className: 'custom-marker',
            iconSize: [14, 14],
            iconAnchor: [7, 7]
        });

        const marker = L.marker([p.lat, p.lng], { icon: icon });

        const isLoggedIn = !!localStorage.getItem('ca_user_email');
        let popupContent = '<h4>' + p.county + ' County</h4>';
        popupContent += '<p class="prop-detail"><strong>Address:</strong> ' + p.address + ', ' + p.city + '</p>';
        popupContent += '<p class="prop-detail"><strong>Parcel:</strong> ' + p.parcelNumber + '</p>';
        popupContent += '<p class="prop-detail"><strong>Type:</strong> ' + p.propertyType + '</p>';
        popupContent += '<p class="prop-price">Taxes Owed: $' + p.taxesOwed.toLocaleString() + '</p>';
        popupContent += '<p class="prop-detail"><strong>Assessed:</strong> $' + p.assessedValue.toLocaleString() + '</p>';
        popupContent += '<p class="prop-detail"><strong>Min Bid:</strong> $' + p.minimumBid.toLocaleString() + '</p>';
        popupContent += '<p class="prop-detail"><strong>Auction:</strong> ' + p.auctionDate + '</p>';
        popupContent += '<p class="prop-detail"><strong>Sale Type:</strong> ' + p.saleType + '</p>';
        popupContent += '<p class="prop-detail"><strong>Status:</strong> ' + p.status + '</p>';

        if (!isLoggedIn || tier === 'free') {
            popupContent += '<p class="upgrade-msg">🔒 Sign up for Silver to see full details</p>';
        }

        marker.bindPopup(popupContent, { maxWidth: 300 });
        markerCluster.addLayer(marker);
    });

    document.getElementById('shownCount').textContent = filtered.length;
    const totalVal = filtered.reduce((s, p) => s + p.assessedValue, 0);
    document.getElementById('totalValue').textContent = '$' + Math.round(totalVal).toLocaleString();
    const avgTax = filtered.length ? filtered.reduce((s, p) => s + p.taxesOwed, 0) / filtered.length : 0;
    document.getElementById('avgTaxes').textContent = '$' + Math.round(avgTax).toLocaleString();
}

function resetFilters() {
    document.querySelectorAll('#countyFilters input').forEach(cb => cb.checked = true);
    document.getElementById('priceMin').value = 0;
    document.getElementById('priceMax').value = 50000;
    if (document.getElementById('typeFilter')) document.getElementById('typeFilter').value = '';
    updateFilters();
}
