
const form = document.getElementById("reportForm");
const reportsList = document.getElementById("reportsList");
const message = document.getElementById("message");
const search = document.getElementById("search");

// Load reports from Supabase
async function loadReports() {
    const { data, error } = await supabaseClient
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        message.textContent = "Error loading reports: " + error.message;
        console.error(error);
        return;
    }

    displayReports(data);
}

// Display reports in the table
function displayReports(reports) {
    reportsList.replaceChildren();

    reports.forEach(report => {
        const row = document.createElement("tr");

        const values = [
            report.patient_id,
            report.test_name,
            report.result,
            report.unit || "-",
            report.status
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const printButton = document.createElement("button");

        printButton.textContent = "Print";
        printButton.onclick = () => printReport(report);

        actionCell.appendChild(printButton);
        row.appendChild(actionCell);
        reportsList.appendChild(row);
    });
}

// Save a new report
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const report = {
        patient_id: document.getElementById("patientId").value.trim(),
        order_id: document.getElementById("orderId").value.trim() || null,
        test_name: document.getElementById("testName").value.trim(),
        result: document.getElementById("result").value.trim(),
        unit: document.getElementById("unit").value.trim(),
        reference_range: document.getElementById("referenceRange").value.trim(),
        status: "Completed"
    };

    message.textContent = "Saving report...";

    const { error } = await supabaseClient
        .from("reports")
        .insert([report]);

    if (error) {
        message.textContent = "Error: " + error.message;
        console.error(error);
        return;
    }

    message.textContent = "Report saved successfully!";
    form.reset();
    await loadReports();
});

// Search reports by patient ID
search.addEventListener("input", async function() {
    const { data, error } = await supabaseClient
        .from("reports")
        .select("*")
        .ilike("patient_id", "%" + search.value + "%")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        return;
    }

    displayReports(data);
});

// Print an individual report
function printReport(report) {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Allow pop-ups to print reports.");
        return;
    }

    const safe = value => String(value ?? "-")
        .replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    printWindow.document.write(`
        <html>
        <head><title>Diagnostic Report</title></head>
        <body>
            <h1>LABCARE</h1>
            <h2>Diagnostic Test Report</h2>
            <hr>
            <p>Patient ID: ${safe(report.patient_id)}</p>
            <p>Test: ${safe(report.test_name)}</p>
            <p>Result: ${safe(report.result)}</p>
            <p>Unit: ${safe(report.unit)}</p>
            <p>Reference Range: ${safe(report.reference_range)}</p>
            <p>Status: ${safe(report.status)}</p>
            <p>Date: ${safe(report.created_at)}</p>
            <button onclick="window.print()">Print</button>
        </body>
        </html>
    `);

    printWindow.document.close();
}

// Load reports when page opens
loadReports();
