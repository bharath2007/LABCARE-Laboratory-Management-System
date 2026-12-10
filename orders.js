import { supabase, showMessage } from "./supabase.js";
import "./common.js";

const patientSelect = document.getElementById("patient_id");
const testSelect = document.getElementById("test_id");
const orderForm = document.getElementById("orderForm");
const ordersBody = document.getElementById("ordersBody");

let availableTests = [];

// Load registered patients
async function loadPatients() {

    const { data, error } = await supabase
        .from("patients")
        .select("id, full_name")
        .order("full_name");

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    patientSelect.innerHTML =
        '<option value="">Choose Patient</option>';

    data.forEach(patient => {

        const option = document.createElement("option");

        option.value = patient.id;
        option.textContent = patient.full_name;

        patientSelect.appendChild(option);
    });
}

// Load diagnostic tests
async function loadTests() {

    const { data, error } = await supabase
        .from("diagnostic_tests")
        .select("id, test_name, sample_type")
        .order("test_name");

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    availableTests = data || [];

    testSelect.innerHTML =
        '<option value="">Choose Test</option>';

    availableTests.forEach(test => {

        const option = document.createElement("option");

        option.value = test.id;
        option.textContent = test.test_name;

        testSelect.appendChild(option);
    });
}

// Create test order
orderForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const selectedTest = availableTests.find(
        test => test.id === testSelect.value
    );

    if (!selectedTest) {
        showMessage("Please select a valid test.", "error");
        return;
    }

    const order = {
        patient_id: patientSelect.value,
        test_id: testSelect.value,
        priority: document.getElementById("priority").value,
        notes: document.getElementById("order_notes").value
    };

    // Insert order into Supabase
    const { data, error } = await supabase
        .from("test_orders")
        .insert(order)
        .select("id")
        .single();

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    // Automatically create sample
    const sample = {
        order_id: data.id,
        sample_type: selectedTest.sample_type,
        status: "Pending"
    };

    const { error: sampleError } = await supabase
        .from("samples")
        .insert(sample);

    if (sampleError) {
        showMessage(
            "Order created, but sample creation failed: " +
            sampleError.message,
            "error"
        );
        return;
    }

    showMessage("Order placed and sample generated successfully!");

    orderForm.reset();

    loadOrders();
});

// Display orders
async function loadOrders() {

    const { data, error } = await supabase
        .from("test_orders")
        .select(`
            id,
            priority,
            status,
            created_at,
            patients(full_name),
            diagnostic_tests(test_name)
        `)
        .order("created_at", { ascending: false });

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    ordersBody.innerHTML = "";

    if (data.length === 0) {
        ordersBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty">
                    No orders found.
                </td>
            </tr>`;
        return;
    }

    data.forEach(order => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${order.id.slice(0, 8)}</td>
            <td>${order.patients?.full_name || "Unknown"}</td>
            <td>${order.diagnostic_tests?.test_name || "Unknown"}</td>
            <td>${order.priority}</td>
            <td><span class="badge">${order.status}</span></td>
            <td>${new Date(order.created_at).toLocaleDateString()}</td>
        `;

        ordersBody.appendChild(row);
    });
}

// Initialize
await Promise.all([
    loadPatients(),
    loadTests()
]);

await loadOrders();