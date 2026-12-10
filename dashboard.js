
import { supabase, showMessage } from "./supabase.js";
import "./common.js";

// Get dashboard elements
const totalPatients = document.getElementById("totalPatients");
const totalTests = document.getElementById("totalTests");
const totalOrders = document.getElementById("totalOrders");
const pendingSamples = document.getElementById("pendingSamples");
const recentOrders = document.getElementById("recentOrders");


// Get total count from a table
async function getCount(tableName) {

    const { count, error } = await supabase
        .from(tableName)
        .select("*", {
            count: "exact",
            head: true
        });

    if (error) {
        throw error;
    }

    return count ?? 0;
}


// Get only pending samples
async function getPendingSampleCount() {

    const { count, error } = await supabase
        .from("samples")
        .select("*", {
            count: "exact",
            head: true
        })
        .eq("status", "Pending");

    if (error) {
        throw error;
    }

    return count ?? 0;
}


// Load dashboard statistics
async function loadStatistics() {

    try {

        const [
            patients,
            tests,
            orders,
            samples
        ] = await Promise.all([

            getCount("patients"),

            getCount("diagnostic_tests"),

            getCount("test_orders"),

            getPendingSampleCount()

        ]);

        totalPatients.textContent = patients;
        totalTests.textContent = tests;
        totalOrders.textContent = orders;
        pendingSamples.textContent = samples;

    } catch (error) {

        console.error("Statistics error:", error);

        showMessage(
            "Unable to load dashboard statistics: " + error.message,
            "error"
        );

    }
}


// Load recent test orders
async function loadRecentOrders() {

    try {

        const { data, error } = await supabase
            .from("test_orders")
            .select(`
                id,
                priority,
                status,
                created_at,
                patients(name),
                diagnostic_tests(test_name)
            `)
            .order("created_at", {
                ascending: false
            })
            .limit(5);

        if (error) {
            throw error;
        }

        recentOrders.innerHTML = "";


        // Check if orders exist
        if (!data || data.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 5;
            cell.textContent = "No test orders available.";

            row.appendChild(cell);
            recentOrders.appendChild(row);

            return;

        }


        // Display each order
        data.forEach(order => {

            const row = document.createElement("tr");

            const values = [

                order.id.slice(0, 8),

                order.patients?.name || "Unknown",

                order.diagnostic_tests?.test_name || "Unknown",

                order.priority || "Normal",

                order.status || "Pending"

            ];

            values.forEach(value => {

                const cell = document.createElement("td");

                cell.textContent = value;

                row.appendChild(cell);

            });

            recentOrders.appendChild(row);

        });

    } catch (error) {

        console.error("Recent orders error:", error);

        recentOrders.innerHTML = "";

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "Unable to load recent orders.";

        row.appendChild(cell);
        recentOrders.appendChild(row);

    }

}


// Initialize dashboard
async function initializeDashboard() {

    await Promise.all([

        loadStatistics(),

        loadRecentOrders()

    ]);

}


// Start dashboard
initializeDashboard();
