/**
 * @jest-environment jsdom
 */

import {fireEvent, screen, waitFor} from "@testing-library/dom"
import { ROUTES_PATH} from "../constants/routes.js";
import {localStorageMock} from "../__mocks__/localStorage.js";

import router from "../app/Router.js";
import mockStore from "../__mocks__/store.js"
import Bills from "../containers/Bills.js";
import BillsUI from "../views/BillsUI.js";
import {bills} from "../fixtures/bills.js";

describe("Given I am connected as an employee", () => {
  describe("When I am on Bills Page", () => {
    test("Then bill icon in vertical layout should be highlighted", async () => {

      Object.defineProperty(window, 'localStorage', { value: localStorageMock })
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
