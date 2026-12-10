import { supabase, showMessage } from "./supabase.js";
import "./common.js";

const samplesBody = document.getElementById("samplesBody");
const statusFilter = document.getElementById("statusFilter");

let allSamples = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Load samples from Supabase
async function loadSamples() {

    const { data, error } = await supabase
        .from("samples")
        .select(`
            id,
            sample_type,
            status,
            created_at,
            test_orders (
                id,
                patients (full_name),
                diagnostic_tests (test_name)
            )
        `)
        .order("created_at", { ascending: false });

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    allSamples = data || [];

    displaySamples(allSamples);
}

// Display samples
function displaySamples(samples) {

    samplesBody.innerHTML = "";

    if (samples.length === 0) {

        samplesBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty">
                    No samples found.
                </td>
            </tr>`;

        return;
    }

    samples.forEach(sample => {

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>${escapeHTML(sample.id.slice(0, 8))}</td>

            <td>${escapeHTML(
                sample.test_orders?.id?.slice(0, 8) || "N/A"
            )}</td>

            <td>${escapeHTML(
                sample.test_orders?.patients?.full_name || "Unknown"
            )}</td>

            <td>${escapeHTML(
                sample.test_orders?.diagnostic_tests?.test_name || "Unknown"
            )}</td>

            <td>${escapeHTML(sample.sample_type)}</td>

            <td>
                <span class="badge">
                    ${escapeHTML(sample.status)}
                </span>
            </td>

            <td>
                <select data-id="${escapeHTML(sample.id)}">

                    <option value="Pending"
                        ${sample.status === "Pending" ? "selected" : ""}>
                        Pending
                    </option>

                    <option value="Collected"
                        ${sample.status === "Collected" ? "selected" : ""}>
                        Collected
                    </option>

                    <option value="Processing"
                        ${sample.status === "Processing" ? "selected" : ""}>
                        Processing
                    </option>

                    <option value="Completed"
                        ${sample.status === "Completed" ? "selected" : ""}>
                        Completed
                    </option>

                    <option value="Rejected"
                        ${sample.status === "Rejected" ? "selected" : ""}>
                        Rejected
                    </option>

                </select>
            </td>
        `;

        samplesBody.appendChild(row);
    });
}

// Update sample status
samplesBody.addEventListener("change", async function(event) {

    const sampleId = event.target.dataset.id;

    if (!sampleId) return;

    const newStatus = event.target.value;

    const { error } = await supabase
        .from("samples")
        .update({
            status: newStatus
        })
        .eq("id", sampleId);

    if (error) {

        showMessage(error.message, "error");

        loadSamples();

        return;
    }

    showMessage("Sample status updated successfully!");

    loadSamples();
});

// Filter samples
statusFilter.addEventListener("change", function() {

    const selectedStatus = this.value;

    if (selectedStatus === "All") {

        displaySamples(allSamples);

    } else {

        const filtered = allSamples.filter(
            sample => sample.status === selectedStatus
        );

        displaySamples(filtered);
    }
});

// Initialize
loadSamples();