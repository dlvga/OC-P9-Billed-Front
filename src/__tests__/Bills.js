/**
 * @jest-environment jsdom
 */

import {fireEvent, screen, waitFor} from "@testing-library/dom"
import BillsUI from "../views/BillsUI.js"
import {bills} from "../fixtures/bills.js"
import {ROUTES_PATH} from "../constants/routes.js";
import {localStorageMock} from "../__mocks__/localStorage.js";
import mockStore from "../__mocks__/store";
import router from "../app/Router.js";
import Bills from "../containers/Bills.js";
import '@testing-library/jest-dom/extend-expect';

jest.mock("../app/Store", () => mockStore)

describe("Given I am connected as an employee", () => {
  describe("When I am on Bills Page", () => {
    test("Then bill icon in vertical layout should be highlighted", async () => {
      
      Object.defineProperty(window, 'localStorage', {value: localStorageMock})
      window.localStorage.setItem('user', JSON.stringify({
        type: 'Employee'
      }))
      const root = document.createElement("div")
      root.setAttribute("id", "root")
      document.body.append(root)
      router()
      window.onNavigate(ROUTES_PATH.Bills)
      await waitFor(() => screen.getByTestId('icon-window'))
      const windowIcon = screen.getByTestId('icon-window')
      expect(windowIcon.classList.contains('active-icon')).toBe(true)
      
    })
    test("Then bills should be ordered from latest to earliest", async () => {
      const onNavigate = jest.fn()
      Object.defineProperty(window, 'localStorage', {value: localStorageMock})
      window.localStorage.setItem('user', JSON.stringify({
        type: 'Employee'
      }))
      const billsInstance = new Bills({
        document,
        onNavigate,
        store: mockStore,
        localStorage: window.localStorage
      })
      
      const billsData = await billsInstance.getBills()
      
      const dates = billsData.map(bill => bill.dateFromDb)
      const antiChrono = (a, b) => ((a < b) ? 1 : -1)
      const datesSorted = [...dates].sort(antiChrono)
      
      expect(dates).toEqual(datesSorted)
    })
    
    test("Then I should be able to click on new bill button to navigate to NewBill page", () => {
      const onNavigate = jest.fn()
      
      document.body.innerHTML = BillsUI({data: bills})
      
      new Bills({
        document,
        onNavigate,
        store: null,
        localStorage: null
      })
      
      const buttonNewBill = screen.getByTestId('btn-new-bill')
      fireEvent.click(buttonNewBill)
      
      expect(onNavigate).toHaveBeenCalledWith(ROUTES_PATH['NewBill'])
    })
    
    test("Then clicking eye icon should trigger modal display", () => {
      // Mock jQuery
      $.fn.modal = jest.fn()
      $.fn.find = jest.fn().mockReturnValue({
        html: jest.fn()
      })
      $.fn.width = jest.fn().mockReturnValue(500)
      
      document.body.innerHTML = BillsUI({data: bills})
      new Bills({
        document,
        onNavigate: null,
        store: null,
        localStorage: null
      });
      
      const iconEye = screen.getAllByTestId('icon-eye')[0]
      fireEvent.click(iconEye)
      
      expect($.fn.modal).toHaveBeenCalledWith('show')
    })
  })
})

// Integration tests GET
describe("Given I am a user connected as employee", () => {
  describe("When I navigate to Bills", () => {
    // Setup
    const setupTestEnvironment = () => {
      document.body.innerHTML = '';
      
      Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
      });
      
      // Configure localStorage with employee credentials
      window.localStorage.setItem(
        "user",
        JSON.stringify({type: "Employee", email: "john.doe@gmail.com"})
      );
      
      // Setup: Initialize DOM
      const root = document.createElement("div");
      root.setAttribute("id", "root");
      document.body.append(root);
    };
    
    beforeEach(() => {
      setupTestEnvironment();
      router();
    });
    
    afterEach(() => {
      jest.clearAllMocks();
    });
    
    test("fetches bills from mock API GET", async () => {
      // Create spy to monitor API call
      const billsListSpy = jest.spyOn(mockStore.bills(), 'list');
      window.onNavigate(ROUTES_PATH.Bills);
      
      // Verify API was called
      await waitFor(() => {
        expect(billsListSpy).toHaveBeenCalled();
      });
      
      // Verify the page title is displayed
      await waitFor(() => screen.getByText("Mes notes de frais"), {
        timeout: 3000
      });
      
      // Verify new bill button is present and visible
      const newBillButton = screen.getByText("Nouvelle note de frais");
      expect(newBillButton).toBeInTheDocument();
      expect(newBillButton).toBeVisible();
      
      // Verify table is rendered with data
      const tableBody = screen.getByTestId("tbody");
      expect(tableBody).toBeInTheDocument();
      
      // Verify bills data is displayed in table rows
      const rows = tableBody.querySelectorAll('tr');
      expect(rows.length).toBeGreaterThan(0);
    });
    
    // Error handling scenarios
    describe("When an error occurs on API", () => {
      beforeEach(() => {
        jest.spyOn(mockStore, "bills")
      })
      
      test("fetches bills from an API and fails with 404 message error", async () => {
        
        mockStore.bills.mockImplementationOnce(() => {
          return {
            list: () => {
              return Promise.reject(new Error("Erreur 404"))
            }
          }
        })
        
        window.onNavigate(ROUTES_PATH.Bills)
        await waitFor(() => expect(screen.getByText(/Erreur 404/)).toBeTruthy())
      })
      
      test("fetches messages from an API and fails with 500 message error", async () => {
        
        mockStore.bills.mockImplementationOnce(() => {
          return {
            list: () => {
              return Promise.reject(new Error("Erreur 500"))
            }
          }
        })
        
        window.onNavigate(ROUTES_PATH.Bills)
        await waitFor(() => expect(screen.getByText(/Erreur 500/)).toBeTruthy())
      })
    })
  });
});
